import importlib.util
import io
from typing import Optional

from fastapi import HTTPException, status
from PIL import Image, UnidentifiedImageError

from app.config import get_settings
from app.schemas.common import ModuleStatusResponse
from app.schemas.vision import DetectedObject, SpatialPosition, VisionAnalysisResponse, VisionMode
from app.utils.logger import get_logger

logger = get_logger("accessone.vision")

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
GEMINI_VISION_MODELS = ("gemini-3.5-flash-lite", "gemini-3.5-flash")

_yolo_model = None
_yolo_load_attempted = False


def _is_ultralytics_installed() -> bool:
    return importlib.util.find_spec("ultralytics") is not None


def _get_yolo_model():
    global _yolo_model, _yolo_load_attempted
    if _yolo_load_attempted:
        return _yolo_model
    _yolo_load_attempted = True
    try:
        from ultralytics import YOLO

        _yolo_model = YOLO("yolov8n.pt")
        logger.info("YOLOv8n model loaded successfully.")
    except Exception as exc:
        logger.warning("YOLOv8n unavailable (%s). Falling back if possible.", type(exc).__name__)
        _yolo_model = None
    return _yolo_model


def get_vision_status() -> ModuleStatusResponse:
    settings = get_settings()
    gemini_ready = bool(settings.gemini_api_key.strip())
    yolo_pkg = _is_ultralytics_installed()
    return ModuleStatusResponse(
        module="vision",
        stage_status="ready" if (gemini_ready or yolo_pkg) else "awaiting_env_keys",
        ready_for_inference=gemini_ready or yolo_pkg,
        required_external_services=[
            "GEMINI_API_KEY (for scene description & OCR)",
            "ultralytics yolov8n.pt (for everyday object detection)",
        ],
        notes=(
            "Vision AI endpoint POST /api/v1/vision/analyze supports describe, ocr, and objects modes. "
            "Does not guarantee safe navigation or obstacle avoidance."
        ),
    )


def _compute_position(x_center: float, image_width: int) -> SpatialPosition:
    if image_width <= 0:
        return "center"
    ratio = x_center / float(image_width)
    if ratio < 0.35:
        return "left"
    if ratio > 0.65:
        return "right"
    return "center"


def _detect_objects_yolo(image: Image.Image) -> list[DetectedObject]:
    model = _get_yolo_model()
    if model is None:
        return []

    results = model.predict(source=image, conf=0.35, verbose=False)
    if not results:
        return []

    res = results[0]
    names = res.names or {}
    boxes = res.boxes
    if boxes is None:
        return []

    detected: list[DetectedObject] = []
    width = image.width
    for box in boxes:
        cls_id = int(box.cls[0].item())
        conf = float(box.conf[0].item())
        xyxy = box.xyxy[0].tolist()
        x_center = (xyxy[0] + xyxy[2]) / 2.0
        label = str(names.get(cls_id, f"object-{cls_id}"))
        detected.append(
            DetectedObject(
                label=label,
                confidence=round(conf, 3),
                position=_compute_position(x_center, width),
            )
        )

    detected.sort(key=lambda item: item.confidence, reverse=True)
    return detected[:12]


def _run_gemini_vision(image: Image.Image, prompt: str) -> tuple[str, str]:
    settings = get_settings()
    api_key = settings.gemini_api_key.strip()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not set in backend/.env. Add your Gemini API key and restart FastAPI.",
        )

    from google import genai

    client = genai.Client(api_key=api_key)
    last_exc: Optional[Exception] = None

    for model_name in GEMINI_VISION_MODELS:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=[prompt, image],
            )
            text = (response.text or "").strip()
            if text:
                return text, model_name
        except Exception as exc:
            last_exc = exc
            logger.warning("Gemini Vision model %s failed: %s", model_name, type(exc).__name__)
            continue

    err_name = type(last_exc).__name__ if last_exc else "EmptyResponse"
    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail=f"Gemini Vision request failed ({err_name}). Verify GEMINI_API_KEY, quota, and internet connectivity.",
    )


def validate_and_open_image(
    image_bytes: bytes, content_type: Optional[str], max_bytes: int
) -> Image.Image:
    if content_type and content_type.lower() not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Please upload JPEG, PNG, or WebP.",
        )
    if not image_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(image_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"Image exceeds maximum allowed size ({max_bytes // (1024 * 1024)} MB).",
        )

    try:
        img = Image.open(io.BytesIO(image_bytes))
        return img.convert("RGB")
    except UnidentifiedImageError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not decode image file. Ensure it is a valid JPEG, PNG, or WebP image.",
        )


def analyze_vision_image(
    image_bytes: bytes, content_type: Optional[str], mode: VisionMode
) -> VisionAnalysisResponse:
    settings = get_settings()
    image = validate_and_open_image(image_bytes, content_type, settings.max_upload_bytes)

    if mode == "ocr":
        prompt = (
            "You are an accessibility OCR reader. Extract all readable printed or handwritten text "
            "from this image accurately in natural reading order. Return ONLY the extracted text. "
            "If no readable text is present, reply with exactly: NO_TEXT_FOUND"
        )
        raw_text, used_model = _run_gemini_vision(image, prompt)
        if raw_text == "NO_TEXT_FOUND":
            return VisionAnalysisResponse(
                mode="ocr",
                summary="No readable text was detected in this image.",
                extracted_text="",
                engines_used=[used_model],
            )
        return VisionAnalysisResponse(
            mode="ocr",
            summary=f"Extracted text: {raw_text}",
            extracted_text=raw_text,
            engines_used=[used_model],
        )

    if mode == "objects":
        detected = _detect_objects_yolo(image)
        engines = ["yolov8n"] if detected or _get_yolo_model() is not None else []

        if detected:
            parts = [
                f"{item.label} ({int(item.confidence * 100)}%, {item.position})"
                for item in detected[:6]
            ]
            summary = f"Detected {len(detected)} object(s): " + ", ".join(parts) + "."
            return VisionAnalysisResponse(
                mode="objects",
                summary=summary,
                detected_objects=detected,
                engines_used=engines,
            )

        if settings.gemini_api_key.strip():
            gemini_summary, used_model = _run_gemini_vision(
                image,
                "Identify the main everyday objects visible in this photo and state whether each "
                "is on the left, center, or right in 2 concise sentences.",
            )
            return VisionAnalysisResponse(
                mode="objects",
                summary=gemini_summary,
                detected_objects=[],
                engines_used=[*engines, used_model],
            )

        return VisionAnalysisResponse(
            mode="objects",
            summary="No supported everyday objects were detected with high confidence in this image.",
            detected_objects=[],
            engines_used=engines,
        )

    # Default: natural-language scene description
    detected = _detect_objects_yolo(image)
    engines: list[str] = []
    object_hint = ""
    if detected:
        engines.append("yolov8n")
        top_labels = ", ".join(f"{d.label} ({d.position})" for d in detected[:5])
        object_hint = f" Helpful detected cues: {top_labels}."

    describe_prompt = (
        "You are an accessibility visual assistant for a blind or low-vision user. "
        "Describe this scene clearly and concisely in 2 to 3 plain sentences, highlighting key "
        "items and whether they appear on the left, center, or right. "
        "Do not claim the path is safe for navigation." + object_hint
    )
    summary, used_model = _run_gemini_vision(image, describe_prompt)
    engines.append(used_model)
    return VisionAnalysisResponse(
        mode="describe",
        summary=summary,
        detected_objects=detected,
        engines_used=engines,
    )
