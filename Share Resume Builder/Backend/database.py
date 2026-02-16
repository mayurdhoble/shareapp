import aiosqlite
import json
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "resumeforge.db")


async def get_db():
    db = await aiosqlite.connect(DB_PATH)
    db.row_factory = aiosqlite.Row
    return db


async def init_db():
    db = await aiosqlite.connect(DB_PATH)
    await db.execute("""
        CREATE TABLE IF NOT EXISTS profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT,
            full_name TEXT,
            email TEXT,
            phone TEXT,
            location TEXT,
            linkedin TEXT,
            github TEXT,
            portfolio TEXT,
            education TEXT,
            experience TEXT,
            projects TEXT,
            skills TEXT,
            languages TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    await db.execute("""
        CREATE TABLE IF NOT EXISTS resumes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            profile_id INTEGER,
            company TEXT,
            role TEXT,
            jd_text TEXT,
            generated_content TEXT,
            cover_letter TEXT,
            cold_email TEXT,
            ats_score INTEGER DEFAULT 0,
            status TEXT DEFAULT 'not_applied',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (profile_id) REFERENCES profiles(id)
        )
    """)
    await db.execute("""
        CREATE TABLE IF NOT EXISTS payments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            profile_id INTEGER,
            razorpay_order_id TEXT,
            razorpay_payment_id TEXT,
            plan TEXT,
            amount INTEGER,
            resumes_granted INTEGER DEFAULT 0,
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (profile_id) REFERENCES profiles(id)
        )
    """)
    # Migration-safe column adds
    for col, table in [
        ("projects", "profiles"), ("cover_letter", "resumes"),
        ("cold_email", "resumes"), ("status", "resumes"),
    ]:
        try:
            await db.execute(f"ALTER TABLE {table} ADD COLUMN {col} TEXT")
        except Exception:
            pass
    await db.commit()
    await db.close()


def _parse_profile(row) -> dict:
    d = dict(row)
    d["education"] = json.loads(d.get("education") or "[]")
    d["experience"] = json.loads(d.get("experience") or "[]")
    d["projects"] = json.loads(d.get("projects") or "[]")
    return d


# --- Profile CRUD ---

async def save_profile(data: dict, user_id: str = None) -> int:
    db = await get_db()
    lookup_col = "user_id" if user_id else "email"
    lookup_val = user_id if user_id else data.get("email")
    cursor = await db.execute(f"SELECT id FROM profiles WHERE {lookup_col} = ?", (lookup_val,))
    row = await cursor.fetchone()
    if row:
        pid = row[0]
        await db.execute("""
            UPDATE profiles SET full_name=?, phone=?, location=?, linkedin=?, github=?, portfolio=?,
            education=?, experience=?, projects=?, skills=?, languages=?, email=? WHERE id=?
        """, (
            data.get("full_name"), data.get("phone"), data.get("location"),
            data.get("linkedin"), data.get("github"), data.get("portfolio"),
            json.dumps(data.get("education", [])), json.dumps(data.get("experience", [])),
            json.dumps(data.get("projects", [])),
            data.get("skills", ""), data.get("languages", "English"),
            data.get("email", ""), pid
        ))
    else:
        cursor = await db.execute("""
            INSERT INTO profiles (user_id, full_name, email, phone, location, linkedin, github, portfolio,
            education, experience, projects, skills, languages)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            user_id or "", data.get("full_name"), data.get("email", ""), data.get("phone"), data.get("location"),
            data.get("linkedin"), data.get("github"), data.get("portfolio"),
            json.dumps(data.get("education", [])), json.dumps(data.get("experience", [])),
            json.dumps(data.get("projects", [])),
            data.get("skills", ""), data.get("languages", "English")
        ))
        pid = cursor.lastrowid
    await db.commit()
    await db.close()
    return pid


async def get_profile_by_user_id(user_id: str) -> dict | None:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM profiles WHERE user_id = ?", (user_id,))
    row = await cursor.fetchone()
    await db.close()
    return _parse_profile(row) if row else None


async def get_profile(profile_id: int) -> dict | None:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM profiles WHERE id = ?", (profile_id,))
    row = await cursor.fetchone()
    await db.close()
    return _parse_profile(row) if row else None


async def get_profile_by_email(email: str) -> dict | None:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM profiles WHERE email = ?", (email,))
    row = await cursor.fetchone()
    await db.close()
    return _parse_profile(row) if row else None


# --- Resume CRUD ---

async def save_resume(data: dict) -> int:
    db = await get_db()
    cursor = await db.execute("""
        INSERT INTO resumes (profile_id, company, role, jd_text, generated_content,
        cover_letter, cold_email, ats_score, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        data["profile_id"], data.get("company"), data.get("role"),
        data.get("jd_text"), json.dumps(data.get("generated_content", {})),
        data.get("cover_letter", ""), data.get("cold_email", ""),
        data.get("ats_score", 0), data.get("status", "not_applied")
    ))
    rid = cursor.lastrowid
    await db.commit()
    await db.close()
    return rid


async def update_resume_status(resume_id: int, status: str) -> bool:
    db = await get_db()
    await db.execute("UPDATE resumes SET status = ? WHERE id = ?", (status, resume_id))
    await db.commit()
    await db.close()
    return True


async def get_resumes_by_profile(profile_id: int) -> list:
    db = await get_db()
    cursor = await db.execute(
        "SELECT * FROM resumes WHERE profile_id = ? ORDER BY created_at DESC", (profile_id,)
    )
    rows = await cursor.fetchall()
    await db.close()
    results = []
    for row in rows:
        d = dict(row)
        d["generated_content"] = json.loads(d.get("generated_content") or "{}")
        results.append(d)
    return results


async def get_resume(resume_id: int) -> dict | None:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM resumes WHERE id = ?", (resume_id,))
    row = await cursor.fetchone()
    await db.close()
    if not row:
        return None
    d = dict(row)
    d["generated_content"] = json.loads(d.get("generated_content") or "{}")
    return d


# --- Usage & Payments ---

async def get_resume_count(profile_id: int) -> int:
    db = await get_db()
    cursor = await db.execute("SELECT COUNT(*) FROM resumes WHERE profile_id = ?", (profile_id,))
    row = await cursor.fetchone()
    await db.close()
    return row[0] if row else 0


async def get_paid_resume_credits(profile_id: int) -> int:
    """Total resumes granted via successful payments."""
    db = await get_db()
    cursor = await db.execute(
        "SELECT COALESCE(SUM(resumes_granted), 0) FROM payments WHERE profile_id = ? AND status = 'paid'",
        (profile_id,)
    )
    row = await cursor.fetchone()
    await db.close()
    return row[0] if row else 0


async def save_payment(data: dict) -> int:
    db = await get_db()
    cursor = await db.execute("""
        INSERT INTO payments (profile_id, razorpay_order_id, plan, amount, resumes_granted, status)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        data["profile_id"], data["razorpay_order_id"], data.get("plan", ""),
        data["amount"], data.get("resumes_granted", 0), data.get("status", "pending")
    ))
    pid = cursor.lastrowid
    await db.commit()
    await db.close()
    return pid


async def complete_payment(razorpay_order_id: str, razorpay_payment_id: str) -> bool:
    db = await get_db()
    await db.execute(
        "UPDATE payments SET status = 'paid', razorpay_payment_id = ? WHERE razorpay_order_id = ?",
        (razorpay_payment_id, razorpay_order_id)
    )
    await db.commit()
    await db.close()
    return True
