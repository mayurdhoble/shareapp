"""Supabase JWT auth middleware for FastAPI — minimal implementation."""
import jwt
from fastapi import Request, HTTPException
from config import SUPABASE_JWT_SECRET


async def get_current_user(request: Request) -> dict:
    """Extract and verify Supabase JWT from Authorization header.
    Returns user dict with 'sub' (user_id) and 'email'."""
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(401, "Missing authentication token")

    token = auth[7:]
    try:
        payload = jwt.decode(
            token,
            SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            audience="authenticated",
        )
        return {"user_id": payload["sub"], "email": payload.get("email", "")}
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")
