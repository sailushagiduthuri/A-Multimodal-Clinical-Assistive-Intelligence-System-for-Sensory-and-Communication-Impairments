import base64
import binascii

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status

from app.schemas.common import ModuleStatusResponse
from app.schemas.vision import VisionAnalysisResponse, VisionBase64Request, VisionMode
from app.services.vision_service import analyze_vision_image, get_vision_status

router = APIRouter(prefix="/vision", tags=["Vision AI"])


@router.get("/status", response_model=ModuleStatusResponse)
def vision_status() -> ModuleStatusResponse:
    return get_vision_status()


@router.post("/analyze", response_model=VisionAnalysisResponse)
async def analyze_image(
    file: UploadFile = File(..., description="JPEG, PNG, or WebP photograph"),
    mode: VisionMode = Form("describe"),
) -> VisionAnalysisResponse:
    """
    Processes a captured or uploaded photograph in memory (never saved to disk)
    and returns scene descriptions, OCR text, or YOLOv8 object detections.
    """
    image_bytes = await file.read()
    return analyze_vision_image(
        image_bytes=image_bytes,
        content_type=file.content_type,
        mode=mode,
    )


@router.post("/analyze-base64", response_model=VisionAnalysisResponse)
async def analyze_image_base64(payload: VisionBase64Request) -> VisionAnalysisResponse:
    """
    Accepts a base64-encoded image from Expo/React Native clients and processes
    it in memory without saving files to disk.
    """
    raw_b64 = payload.image_base64.strip()
    if raw_b64.startswith("data:") and "," in raw_b64:
        raw_b64 = raw_b64.split(",", 1)[1]

    try:
        image_bytes = base64.b64decode(raw_b64, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid base64 image payload.",
        )

    return analyze_vision_image(
        image_bytes=image_bytes,
        content_type=payload.mime_type,
        mode=payload.mode,
    )
