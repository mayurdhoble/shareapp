"""ResumeForge AI — FastAPI Backend"""
from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import io
import hmac
import hashlib
import razorpay
import uvicorn

from config import (APP_HOST, APP_PORT, CORS_ORIGINS,
                    RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET,
                    FREE_RESUME_LIMIT, PLANS)
from database import (init_db, save_profile, get_profile, get_profile_by_email,
                       get_profile_by_user_id, save_resume, get_resumes_by_profile,
                       get_resume, update_resume_status,
                       get_resume_count, get_paid_resume_credits,
                       save_payment, complete_payment)
from llm_service import generate_resume_content, generate_cover_letter, generate_cold_email
from pdf_generator import generate_pdf
from auth import get_current_user


app = FastAPI(title="ResumeForge AI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Razorpay client
rz_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)) if RAZORPAY_KEY_ID else None


@app.on_event("startup")
async def startup():
    await init_db()


# --- Pydantic Models ---

class Education(BaseModel):
    degree: str = ""
    university: str = ""
    startDate: str = ""
    endDate: str = ""
    cgpa: str = ""
    present: bool = False

class Experience(BaseModel):
    company: str = ""
    position: str = ""
    startDate: str = ""
    endDate: str = ""
    description: str = ""
    present: bool = False

class Project(BaseModel):
    name: str = ""
    description: str = ""
    techStack: str = ""
    link: str = ""

class ProfileCreate(BaseModel):
    full_name: str
    email: str
    phone: str = ""
    location: str = ""
    linkedin: str = ""
    github: str = ""
    portfolio: str = ""
    education: list[Education] = []
    experience: list[Experience] = []
    projects: list[Project] = []
    skills: str = ""
    languages: str = "English"

class GenerateRequest(BaseModel):
    profile_id: int
    company: str = ""
    role: str = ""
    jd_text: str
    include_cover_letter: bool = False
    include_cold_email: bool = False

class StatusUpdate(BaseModel):
    status: str

class OrderRequest(BaseModel):
    profile_id: int
    plan: str  # "starter" or "pro"

class VerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


# --- API Endpoints ---

@app.get("/")
async def root():
    return {"message": "ResumeForge AI API", "version": "1.0.0"}


# --- Profile ---

@app.post("/api/profile")
async def create_profile(data: ProfileCreate, request: Request):
    profile_data = data.model_dump()
    profile_data["education"] = [e.model_dump() for e in data.education]
    profile_data["experience"] = [e.model_dump() for e in data.experience]
    profile_data["projects"] = [p.model_dump() for p in data.projects]

    user_id = None
    try:
        user = await get_current_user(request)
        user_id = user["user_id"]
    except HTTPException:
        pass

    pid = await save_profile(profile_data, user_id=user_id)
    return {"id": pid, "message": "Profile saved"}


@app.get("/api/profile/{profile_id}")
async def read_profile(profile_id: int):
    profile = await get_profile(profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found")
    return profile


@app.get("/api/profile/email/{email}")
async def read_profile_by_email(email: str):
    profile = await get_profile_by_email(email)
    if not profile:
        raise HTTPException(404, "Profile not found")
    return profile


@app.get("/api/me/profile")
async def my_profile(request: Request):
    user = await get_current_user(request)
    profile = await get_profile_by_user_id(user["user_id"])
    if not profile:
        return {"exists": False}
    return {**profile, "exists": True}


# --- Usage & Payments ---

@app.get("/api/usage/{profile_id}")
async def get_usage(profile_id: int):
    """Check how many resumes user has used vs their limit."""
    used = await get_resume_count(profile_id)
    paid_credits = await get_paid_resume_credits(profile_id)
    total_limit = FREE_RESUME_LIMIT + paid_credits
    return {
        "used": used,
        "limit": total_limit,
        "free_limit": FREE_RESUME_LIMIT,
        "paid_credits": paid_credits,
        "remaining": max(0, total_limit - used),
        "can_generate": used < total_limit,
        "plans": {k: {"amount": v["amount"] // 100, "resumes": v["resumes"], "label": v["label"]} for k, v in PLANS.items()},
    }


@app.post("/api/payment/create-order")
async def create_order(data: OrderRequest):
    """Create a Razorpay order for a plan."""
    if not rz_client:
        raise HTTPException(500, "Payment gateway not configured")
    plan = PLANS.get(data.plan)
    if not plan:
        raise HTTPException(400, f"Invalid plan. Choose from: {', '.join(PLANS.keys())}")

    order = rz_client.order.create({
        "amount": plan["amount"],
        "currency": "INR",
        "receipt": f"rf_{data.profile_id}_{data.plan}",
        "notes": {"profile_id": str(data.profile_id), "plan": data.plan},
    })

    await save_payment({
        "profile_id": data.profile_id,
        "razorpay_order_id": order["id"],
        "plan": data.plan,
        "amount": plan["amount"],
        "resumes_granted": plan["resumes"],
        "status": "pending",
    })

    return {
        "order_id": order["id"],
        "amount": plan["amount"],
        "currency": "INR",
        "key_id": RAZORPAY_KEY_ID,
        "plan": data.plan,
        "label": plan["label"],
    }


@app.post("/api/payment/verify")
async def verify_payment(data: VerifyRequest):
    """Verify Razorpay payment signature and activate credits."""
    expected = hmac.new(
        RAZORPAY_KEY_SECRET.encode(),
        f"{data.razorpay_order_id}|{data.razorpay_payment_id}".encode(),
        hashlib.sha256
    ).hexdigest()

    if expected != data.razorpay_signature:
        raise HTTPException(400, "Payment verification failed — invalid signature")

    await complete_payment(data.razorpay_order_id, data.razorpay_payment_id)
    return {"message": "Payment verified and credits activated", "success": True}


# --- Resume Generation ---

@app.post("/api/generate")
async def generate(data: GenerateRequest):
    """Generate resume + optional cover letter & cold email (with usage limit)."""
    profile = await get_profile(data.profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found. Please create a profile first.")

    # Check usage limit
    used = await get_resume_count(data.profile_id)
    paid_credits = await get_paid_resume_credits(data.profile_id)
    total_limit = FREE_RESUME_LIMIT + paid_credits
    if used >= total_limit:
        raise HTTPException(402, "Resume limit reached. Please purchase a plan to generate more resumes.")

    content = await generate_resume_content(profile, data.jd_text, data.company, data.role)

    cover_letter = ""
    cold_email = ""
    if data.include_cover_letter:
        cover_letter = await generate_cover_letter(profile, data.jd_text, data.company, data.role)
    if data.include_cold_email:
        cold_email = await generate_cold_email(profile, data.jd_text, data.company, data.role)

    resume_id = await save_resume({
        "profile_id": data.profile_id,
        "company": data.company,
        "role": data.role,
        "jd_text": data.jd_text,
        "generated_content": content,
        "cover_letter": cover_letter,
        "cold_email": cold_email,
        "ats_score": content.get("ats_score", 0),
    })

    return {
        "resume_id": resume_id,
        "content": content,
        "cover_letter": cover_letter,
        "cold_email": cold_email,
    }


@app.get("/api/resumes/{profile_id}")
async def list_resumes(profile_id: int):
    return await get_resumes_by_profile(profile_id)


@app.patch("/api/resume/{resume_id}/status")
async def update_status(resume_id: int, data: StatusUpdate):
    valid = ["not_applied", "applied", "interview", "rejected", "offer"]
    if data.status not in valid:
        raise HTTPException(400, f"Status must be one of: {', '.join(valid)}")
    await update_resume_status(resume_id, data.status)
    return {"message": "Status updated", "status": data.status}


@app.get("/api/resume/{resume_id}")
async def read_resume(resume_id: int):
    resume = await get_resume(resume_id)
    if not resume:
        raise HTTPException(404, "Resume not found")
    return resume


@app.get("/api/resume/{resume_id}/pdf")
async def download_pdf(resume_id: int):
    resume = await get_resume(resume_id)
    if not resume:
        raise HTTPException(404, "Resume not found")

    profile = await get_profile(resume["profile_id"])
    if not profile:
        raise HTTPException(404, "Profile not found")

    content = resume.get("generated_content", {})
    pdf_bytes = generate_pdf(profile, content)

    filename = f"resume_{profile.get('full_name', 'download').replace(' ', '_')}_{resume.get('company', 'general')}.pdf"

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


if __name__ == "__main__":
    uvicorn.run("main:app", host=APP_HOST, port=APP_PORT, reload=True)
