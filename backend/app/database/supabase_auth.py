from dataclasses import dataclass
from typing import Optional

import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import get_settings
from app.utils.logger import get_logger

logger = get_logger("accessone.auth")
bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    id: str
    email: Optional[str]
    full_name: Optional[str]


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> AuthenticatedUser:
    """
    Verifies a Supabase Bearer JWT by querying Supabase Auth `/auth/v1/user`.
    Never logs raw tokens or sensitive headers.
    """
    settings = get_settings()
    supabase_url = settings.supabase_url.strip().rstrip("/")
    api_key = (settings.supabase_service_role_key or settings.supabase_anon_key).strip()

    if not supabase_url or not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase authentication is not configured on the backend yet.",
        )

    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization Bearer token.",
        )

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            response = await client.get(
                f"{supabase_url}/auth/v1/user",
                headers={
                    "Authorization": f"Bearer {credentials.credentials}",
                    "apikey": api_key,
                },
            )
    except httpx.RequestError:
        logger.warning("Failed to reach Supabase Auth endpoint during token check.")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not verify session with Supabase Auth service.",
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
        )

    payload = response.json()
    user_metadata = payload.get("user_metadata") or {}
    return AuthenticatedUser(
        id=str(payload["id"]),
        email=payload.get("email"),
        full_name=user_metadata.get("full_name"),
    )
