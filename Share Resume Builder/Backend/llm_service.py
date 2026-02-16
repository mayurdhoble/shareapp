import httpx
import json
from config import OPENROUTER_API_KEY, OPENROUTER_MODEL

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"


async def call_llm(system_prompt: str, user_prompt: str, max_tokens: int = 4000) -> str:
    """Call OpenRouter API and return the response text."""
    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": OPENROUTER_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.7,
        "max_tokens": max_tokens,
    }
    async with httpx.AsyncClient(timeout=90.0) as client:
        resp = await client.post(OPENROUTER_URL, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"]


def _clean_json(raw: str) -> str:
    """Strip markdown fences from LLM response."""
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.split("\n", 1)[1] if "\n" in cleaned else cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    return cleaned.strip()


def _build_profile_prompt(profile: dict, jd_text: str, company: str, role: str) -> str:
    """Build the user prompt with profile + JD context."""
    edu_str = ""
    for e in profile.get("education", []):
        end = "Present" if e.get("present") else e.get("endDate", "")
        edu_str += f"- {e.get('degree','')} at {e.get('university','')}, {e.get('startDate','')} - {end}, GPA: {e.get('cgpa','N/A')}\n"

    exp_str = ""
    for e in profile.get("experience", []):
        end = "Present" if e.get("present") else e.get("endDate", "")
        exp_str += f"- {e.get('position','')} at {e.get('company','')}, {e.get('startDate','')} - {end}\n  {e.get('description','')}\n"

    proj_str = ""
    for p in profile.get("projects", []):
        proj_str += f"- {p.get('name','')}: {p.get('description','')} | Tech: {p.get('techStack','')} | Link: {p.get('link','')}\n"

    return f"""CANDIDATE PROFILE:
Name: {profile.get('full_name', '')}
Email: {profile.get('email', '')}
Phone: {profile.get('phone', '')}
Location: {profile.get('location', '')}
LinkedIn: {profile.get('linkedin', '')}
GitHub: {profile.get('github', '')}

EDUCATION:
{edu_str or 'None provided'}

WORK EXPERIENCE:
{exp_str or 'No prior experience (fresher)'}

PROJECTS:
{proj_str or 'None provided'}

SKILLS: {profile.get('skills', '')}

TARGET COMPANY: {company or 'Not specified'}
TARGET ROLE: {role or 'Not specified'}

JOB DESCRIPTION:
{jd_text}"""


# ————————————————————————— Resume Generation —————————————————————————

RESUME_SYSTEM_PROMPT = """You are an expert ATS resume writer. Given a candidate profile and a job description,
generate a tailored, ATS-optimized resume content. Return ONLY valid JSON (no markdown, no code fences) with this exact structure:

{
  "profile_summary": "2-3 sentence professional summary tailored to the JD",
  "experience": [
    {
      "position": "Job Title",
      "company": "Company Name",
      "start_date": "MM/YYYY",
      "end_date": "MM/YYYY or Present",
      "location": "City",
      "bullets": ["achievement 1 with metrics", "achievement 2 with metrics", "achievement 3"]
    }
  ],
  "projects": [
    {
      "name": "Project Name",
      "tech_stack": "React, Node.js, PostgreSQL",
      "bullets": ["description with tech stack", "impact/result"]
    }
  ],
  "skills": {
    "technical": "Programming: X, Y | Frameworks: A, B | Databases: C, D | Tools: E, F",
    "soft": "communication, teamwork, problem-solving"
  },
  "ats_score": 85,
  "keywords_matched": ["keyword1", "keyword2"]
}

Rules:
- Rewrite experience bullets to match JD keywords naturally
- If candidate has projects matching the JD, tailor their descriptions
- If candidate lacks relevant projects OR is a fresher, GENERATE 2-3 realistic projects that use the JD's required tech stack and demonstrate relevant skills. Make them specific and believable.
- For freshers with no experience, focus heavily on projects and skills
- Prioritize skills that appear in the JD
- Use action verbs and quantified achievements
- ATS score should reflect how well the resume matches the JD (0-100)
- Do NOT fabricate work experience or education — only tailor language and generate projects"""


async def generate_resume_content(profile: dict, jd_text: str, company: str, role: str) -> dict:
    """Generate tailored resume content from profile + JD."""
    user_prompt = _build_profile_prompt(profile, jd_text, company, role)
    user_prompt += "\n\nGenerate the tailored resume content as JSON."

    raw = await call_llm(RESUME_SYSTEM_PROMPT, user_prompt)
    try:
        return json.loads(_clean_json(raw))
    except json.JSONDecodeError:
        return {
            "profile_summary": "Failed to parse LLM response. Please try again.",
            "experience": [], "projects": [],
            "skills": {"technical": profile.get("skills", ""), "soft": ""},
            "ats_score": 0, "keywords_matched": [], "_raw_response": raw
        }


# ————————————————————————— Cover Letter —————————————————————————

COVER_LETTER_PROMPT = """You are an expert career writer. Write a professional, compelling cover letter
tailored to the job description and candidate profile. Keep it under 350 words. Be specific about
why this candidate is a great fit for this company and role. Use a warm but professional tone.
Return ONLY the cover letter text, no JSON, no markdown fences."""


async def generate_cover_letter(profile: dict, jd_text: str, company: str, role: str) -> str:
    """Generate a tailored cover letter."""
    user_prompt = _build_profile_prompt(profile, jd_text, company, role)
    user_prompt += "\n\nWrite a tailored cover letter for this candidate applying to this role."
    return await call_llm(COVER_LETTER_PROMPT, user_prompt, max_tokens=1500)


# ————————————————————————— Cold Email —————————————————————————

COLD_EMAIL_PROMPT = """You are an expert at professional networking. Write a short, impactful cold outreach
message that a candidate can send to a recruiter or hiring manager at the target company via email or LinkedIn.
Keep it under 150 words. Be concise, specific, and mention why you're a great fit.
Return ONLY the message text, no JSON, no markdown fences."""


async def generate_cold_email(profile: dict, jd_text: str, company: str, role: str) -> str:
    """Generate a cold email / LinkedIn message for recruiter outreach."""
    user_prompt = _build_profile_prompt(profile, jd_text, company, role)
    user_prompt += "\n\nWrite a concise cold outreach message for a recruiter at this company."
    return await call_llm(COLD_EMAIL_PROMPT, user_prompt, max_tokens=800)
