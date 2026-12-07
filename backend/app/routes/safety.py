from fastapi import APIRouter

from app.schemas.common import ModuleStatusResponse
from app.schemas.safety import EmergencyMessageRequest, EmergencyMessageResponse
from app.services.notification_service import get_safety_status, prepare_sos_workflow

router = APIRouter(prefix="/safety", tags=["Safety Assist"])


@router.get("/status", response_model=ModuleStatusResponse)
def safety_status() -> ModuleStatusResponse:
    return get_safety_status()


@router.post("/prepare-sos", response_model=EmergencyMessageResponse)
def prepare_sos(payload: EmergencyMessageRequest) -> EmergencyMessageResponse:
    """
    Validates user confirmation and optional location consent before building an
    emergency SOS message. Never dispatches real alerts automatically in test mode.
    """
    return prepare_sos_workflow(payload)
