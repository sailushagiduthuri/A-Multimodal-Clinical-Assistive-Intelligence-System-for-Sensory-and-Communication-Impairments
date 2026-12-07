from fastapi import APIRouter

from app.schemas.common import ModuleStatusResponse
from app.schemas.hearing import HearingTranscribeRequest, HearingTranscribeResponse
from app.services.speech_service import get_speech_status, transcribe_and_analyze_audio

router = APIRouter(prefix="/hearing", tags=["Hearing Assist"])


@router.get("/status", response_model=ModuleStatusResponse)
def hearing_status() -> ModuleStatusResponse:
    return get_speech_status()


@router.post("/transcribe", response_model=HearingTranscribeResponse)
def transcribe_audio(payload: HearingTranscribeRequest) -> HearingTranscribeResponse:
    """
    Normalizes an audio clip in temporary storage (immediately wiped), runs NumPy
    spectral/transient environmental sound classification, and transcribes speech.
    """
    return transcribe_and_analyze_audio(
        audio_base64=payload.audio_base64,
        mime_type=payload.mime_type,
        language=payload.language,
    )
