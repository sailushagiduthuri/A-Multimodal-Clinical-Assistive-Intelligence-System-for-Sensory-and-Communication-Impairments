from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.config import get_settings
from app.database.supabase_auth import AuthenticatedUser, get_current_user
from app.schemas.common import ModuleStatusResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


class AuthMeResponse(BaseModel):
    id: str
    email: str | None
    full_name: str | None


@router.get("/status", response_model=ModuleStatusResponse)
def auth_status() -> ModuleStatusResponse:
    settings = get_settings()
    api_key_ready = bool(settings.supabase_service_role_key or settings.supabase_anon_key)
    configured = bool(settings.supabase_url.strip() and api_key_ready)
    return ModuleStatusResponse(
        module="auth",
        stage_status="ready" if configured else "awaiting_env_keys",
        ready_for_inference=configured,
        required_external_services=["SUPABASE_URL", "SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY)"],
        notes=(
            "Supabase Bearer token verification is active at GET /api/v1/auth/me."
            if configured
            else "Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env to enable JWT verification."
        ),
    )


@router.get("/me", response_model=AuthMeResponse)
async def get_authenticated_me(
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> AuthMeResponse:
    return AuthMeResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
    )
