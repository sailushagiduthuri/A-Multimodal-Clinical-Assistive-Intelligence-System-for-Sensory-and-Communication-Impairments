from fastapi import APIRouter

from app.schemas.common import ModuleStatusResponse
from app.schemas.sign import (
    ISLSignDemo,
    SignRecognizeRequest,
    SignRecognizeResponse,
    SignTextToSignRequest,
    SignTextToSignResponse,
    SignVoiceToSignRequest,
    SignVoiceToSignResponse,
)
from app.services.sign_service import (
    get_isl_library,
    get_sign_status,
    recognize_sign_from_image,
    text_to_isl_demonstrations,
    voice_to_isl_demonstrations,
)

router = APIRouter(prefix="/sign", tags=["Sign Bridge"])


@router.get("/status", response_model=ModuleStatusResponse)
def sign_status() -> ModuleStatusResponse:
    return get_sign_status()


@router.get("/library", response_model=list[ISLSignDemo])
def list_isl_library() -> list[ISLSignDemo]:
    """Returns the curated, validated starter Indian Sign Language (ISL) vocabulary."""
    return get_isl_library()


@router.post("/text-to-sign", response_model=SignTextToSignResponse)
def convert_text_to_sign(payload: SignTextToSignRequest) -> SignTextToSignResponse:
    """Maps typed text to validated ISL demonstrations and flags unsupported words."""
    return text_to_isl_demonstrations(payload.text)


@router.post("/voice-to-sign", response_model=SignVoiceToSignResponse)
def convert_voice_to_sign(payload: SignVoiceToSignRequest) -> SignVoiceToSignResponse:
    """Transcribes speech audio and maps recognized words to validated ISL demonstrations."""
    return voice_to_isl_demonstrations(
        audio_base64=payload.audio_base64,
        mime_type=payload.mime_type,
        language=payload.language,
    )


@router.post("/recognize", response_model=SignRecognizeResponse)
def recognize_sign_gesture(payload: SignRecognizeRequest) -> SignRecognizeResponse:
    """Detects 21 MediaPipe hand landmarks and classifies supported static hand gestures."""
    return recognize_sign_from_image(
        image_base64=payload.image_base64,
        mime_type=payload.mime_type,
    )
