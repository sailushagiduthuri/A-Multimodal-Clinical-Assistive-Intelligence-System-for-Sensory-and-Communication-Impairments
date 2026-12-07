import base64
import binascii
import importlib.util
import json
import math
from pathlib import Path
from typing import Optional

import numpy as np
from fastapi import HTTPException, status
from PIL import Image

from app.config import get_settings
from app.schemas.common import ModuleStatusResponse
from app.schemas.sign import (
    HandLandmarkPoint,
    ISLSignDemo,
    SignRecognizeResponse,
    SignTextToSignResponse,
    SignVoiceToSignResponse,
)
from app.services.isl_vocabulary import VALIDATED_ISL_LIBRARY, match_validated_isl_text
from app.services.speech_service import transcribe_and_analyze_audio
from app.services.vision_service import validate_and_open_image
from app.utils.logger import get_logger

logger = get_logger("accessone.sign")

MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "hand_landmarker.task"
GEMINI_SIGN_MODELS = ("gemini-3.5-flash-lite", "gemini-3.5-flash")

_hand_landmarker = None
_landmarker_init_attempted = False
_landmarker_error: Optional[str] = None


def _is_mediapipe_installed() -> bool:
    return importlib.util.find_spec("mediapipe") is not None


def _get_hand_landmarker():
    global _hand_landmarker, _landmarker_init_attempted, _landmarker_error
    if _landmarker_init_attempted:
        return _hand_landmarker
    _landmarker_init_attempted = True

    if not _is_mediapipe_installed() or not MODEL_PATH.exists():
        _landmarker_error = "MediaPipe package or hand_landmarker.task model missing."
        return None

    try:
        from mediapipe.tasks.python import BaseOptions
        from mediapipe.tasks.python.vision import (
            HandLandmarker,
            HandLandmarkerOptions,
            RunningMode,
        )

        options = HandLandmarkerOptions(
            base_options=BaseOptions(model_asset_buffer=MODEL_PATH.read_bytes()),
            running_mode=RunningMode.IMAGE,
            num_hands=1,
            min_hand_detection_confidence=0.45,
            min_hand_presence_confidence=0.45,
        )
        _hand_landmarker = HandLandmarker.create_from_options(options)
        _landmarker_error = None
        logger.info("MediaPipe HandLandmarker loaded successfully.")
    except OSError as exc:
        _landmarker_error = f"MediaPipe native library blocked by OS policy ({type(exc).__name__})."
        logger.warning("MediaPipe HandLandmarker blocked by OS: %s", exc)
        _hand_landmarker = None
    except Exception as exc:
        _landmarker_error = f"MediaPipe initialization error ({type(exc).__name__})."
        logger.warning("Failed to initialize HandLandmarker: %s", type(exc).__name__)
        _hand_landmarker = None

    return _hand_landmarker


def get_sign_status() -> ModuleStatusResponse:
    settings = get_settings()
    landmarker = _get_hand_landmarker()
    gemini_ready = bool(settings.gemini_api_key.strip())
    ready = (landmarker is not None) or gemini_ready

    if landmarker is not None:
        note = (
            f"Sign Bridge ready with MediaPipe 21-landmark hand tracking and a validated "
            f"{len(VALIDATED_ISL_LIBRARY)}-sign ISL library."
        )
    elif gemini_ready:
        note = (
            f"{_landmarker_error or 'MediaPipe unavailable.'} "
            "Sign recognition uses Gemini Vision static-gesture fallback."
        )
    else:
        note = _landmarker_error or "MediaPipe unavailable and GEMINI_API_KEY is unset."

    return ModuleStatusResponse(
        module="sign",
        stage_status="ready" if ready else "awaiting_env_keys",
        ready_for_inference=ready,
        required_external_services=[
            "MediaPipe hand_landmarker.task",
            "GEMINI_API_KEY (Voice-to-Sign & fallback if MediaPipe DLL is blocked by OS)",
        ],
        notes=note,
    )


def get_isl_library() -> list[ISLSignDemo]:
    return VALIDATED_ISL_LIBRARY


def text_to_isl_demonstrations(text: str) -> SignTextToSignResponse:
    matched, unsupported, is_partial, notice = match_validated_isl_text(text)
    return SignTextToSignResponse(
        input_text=text.strip(),
        matched_signs=matched,
        unsupported_tokens=unsupported,
        is_partial_match=is_partial,
        coverage_notice=notice,
    )


def voice_to_isl_demonstrations(
    audio_base64: str, mime_type: str, language: str = "en-US"
) -> SignVoiceToSignResponse:
    hearing_res = transcribe_and_analyze_audio(
        audio_base64=audio_base64,
        mime_type=mime_type,
        language=language,
    )
    transcript = hearing_res.transcript.strip()
    if not transcript:
        return SignVoiceToSignResponse(
            transcript="",
            language=language,
            matched_signs=[],
            unsupported_tokens=[],
            is_partial_match=False,
            coverage_notice="No clear speech was detected in this recording. Try speaking clearly.",
        )

    matched, unsupported, is_partial, notice = match_validated_isl_text(transcript)
    return SignVoiceToSignResponse(
        transcript=transcript,
        language=language,
        matched_signs=matched,
        unsupported_tokens=unsupported,
        is_partial_match=is_partial,
        coverage_notice=notice,
    )


def _dist2d(a, b) -> float:
    return math.hypot(a.x - b.x, a.y - b.y)


def _classify_hand_landmarks(landmarks) -> tuple[Optional[str], Optional[str], float, dict[str, bool]]:
    """
    Classifies a 21-point MediaPipe hand landmark set using wrist-relative geometry
    (rotation-tolerant across camera orientations).
    """
    wrist = landmarks[0]
    hand_scale = max(_dist2d(wrist, landmarks[9]), 1e-4)

    index_ext = _dist2d(wrist, landmarks[8]) > _dist2d(wrist, landmarks[6]) * 1.12
    middle_ext = _dist2d(wrist, landmarks[12]) > _dist2d(wrist, landmarks[10]) * 1.12
    ring_ext = _dist2d(wrist, landmarks[16]) > _dist2d(wrist, landmarks[14]) * 1.12
    pinky_ext = _dist2d(wrist, landmarks[20]) > _dist2d(wrist, landmarks[18]) * 1.12

    thumb_ext = (
        _dist2d(landmarks[4], landmarks[17]) > _dist2d(landmarks[2], landmarks[17]) * 1.22
        and _dist2d(landmarks[4], landmarks[5]) > hand_scale * 0.42
    )

    finger_states = {
        "thumb": bool(thumb_ext),
        "index": bool(index_ext),
        "middle": bool(middle_ext),
        "ring": bool(ring_ext),
        "pinky": bool(pinky_ext),
    }

    thumb_index_pinch = _dist2d(landmarks[4], landmarks[8]) < hand_scale * 0.36

    if thumb_index_pinch and middle_ext and ring_ext and pinky_ext:
        return "OK_SIGN", "OK / Fine", 0.87, finger_states

    if thumb_ext and index_ext and middle_ext and ring_ext and pinky_ext:
        return "OPEN_PALM", "Hello / Stop (5)", 0.92, finger_states

    if not thumb_ext and index_ext and middle_ext and ring_ext and pinky_ext:
        return "FOUR_FINGERS", "Four (4)", 0.90, finger_states

    if not thumb_ext and index_ext and middle_ext and ring_ext and not pinky_ext:
        return "THREE_FINGERS", "Three (3) / Water", 0.88, finger_states

    if not thumb_ext and index_ext and middle_ext and not ring_ext and not pinky_ext:
        return "TWO_FINGERS", "Two (2) / Peace", 0.90, finger_states

    if not thumb_ext and index_ext and not middle_ext and not ring_ext and not pinky_ext:
        return "ONE_FINGER", "One (1) / Point", 0.90, finger_states

    if thumb_ext and not index_ext and not middle_ext and not ring_ext and not pinky_ext:
        if landmarks[4].y < wrist.y:
            return "THUMBS_UP", "Yes / Good", 0.89, finger_states
        return "THUMB_OUT", "Thumbs Gesture", 0.78, finger_states

    if thumb_ext and not index_ext and not middle_ext and not ring_ext and pinky_ext:
        return "CALL_HAND", "Help / Call", 0.86, finger_states

    if thumb_ext and index_ext and not middle_ext and not ring_ext and pinky_ext:
        return "SUPPORT_SIGN", "Support / Care", 0.85, finger_states

    if not thumb_ext and not index_ext and not middle_ext and not ring_ext and not pinky_ext:
        return "CLOSED_FIST", "No / Zero (0)", 0.88, finger_states

    return None, None, 0.0, finger_states


SUPPORTED_STATIC_SIGNS = {
    "OPEN_PALM": "Hello / Stop (5)",
    "CLOSED_FIST": "No / Zero (0)",
    "ONE_FINGER": "One (1) / Point",
    "TWO_FINGERS": "Two (2) / Peace",
    "THREE_FINGERS": "Three (3) / Water",
    "FOUR_FINGERS": "Four (4)",
    "THUMBS_UP": "Yes / Good",
    "OK_SIGN": "OK / Fine",
    "CALL_HAND": "Help / Call",
    "SUPPORT_SIGN": "Support / Care",
}


def _recognize_sign_with_gemini(pil_image: Image.Image, engine_note: str) -> SignRecognizeResponse:
    settings = get_settings()
    api_key = settings.gemini_api_key.strip()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"{engine_note} Add GEMINI_API_KEY in backend/.env to enable vision fallback.",
        )

    from google import genai

    client = genai.Client(api_key=api_key)
    allowed_keys = ", ".join(SUPPORTED_STATIC_SIGNS.keys())
    prompt = (
        "Inspect this image for a human hand gesture. Respond ONLY with valid JSON with keys:\n"
        '- "hand_detected": boolean\n'
        '- "handedness": "Left" | "Right" | null\n'
        f'- "gesture_id": one of [{allowed_keys}] or "UNSUPPORTED" or null\n'
        '- "confidence": number 0.0 to 1.0\n'
        '- "finger_states": {"thumb": bool, "index": bool, "middle": bool, "ring": bool, "pinky": bool}\n'
        "Do not guess a hand if none is clearly visible. Do not wrap in markdown."
    )

    last_exc: Optional[Exception] = None
    for model_name in GEMINI_SIGN_MODELS:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=[prompt, pil_image],
            )
            raw = (response.text or "").strip()
            if not raw:
                continue
            if raw.startswith("```"):
                raw = raw.strip("`")
                if raw.startswith("json"):
                    raw = raw[4:].strip()
            parsed = json.loads(raw)
            hand_detected = bool(parsed.get("hand_detected", False))
            if not hand_detected:
                return SignRecognizeResponse(
                    hand_detected=False,
                    unsupported_reason="No hand detected in the image. Show one hand clearly in good lighting.",
                    engine=f"{model_name} (mediapipe-blocked-fallback)",
                )

            gesture_id = parsed.get("gesture_id")
            if gesture_id not in SUPPORTED_STATIC_SIGNS:
                gesture_id = None

            corresponding_text = (
                SUPPORTED_STATIC_SIGNS[gesture_id] if gesture_id else None
            )
            raw_states = parsed.get("finger_states") or {}
            finger_states = {
                k: bool(raw_states.get(k, False))
                for k in ("thumb", "index", "middle", "ring", "pinky")
            }

            return SignRecognizeResponse(
                hand_detected=True,
                handedness=parsed.get("handedness"),
                landmarks=[],
                recognized_gesture=gesture_id,
                corresponding_text=corresponding_text,
                confidence=round(min(1.0, max(0.0, float(parsed.get("confidence", 0.75)))), 2),
                finger_states=finger_states,
                unsupported_reason=(
                    None
                    if gesture_id
                    else "Hand detected, but posture does not match a supported static sign yet."
                ),
                engine=f"{model_name} (mediapipe-blocked-fallback)",
            )
        except Exception as exc:
            last_exc = exc
            logger.warning("Gemini sign fallback %s failed: %s", model_name, type(exc).__name__)
            continue

    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail=f"Sign recognition fallback failed ({type(last_exc).__name__ if last_exc else 'Error'}).",
    )


def recognize_sign_from_image(
    image_base64: str, mime_type: str = "image/jpeg"
) -> SignRecognizeResponse:
    settings = get_settings()
    raw_b64 = image_base64.strip()
    if raw_b64.startswith("data:") and "," in raw_b64:
        raw_b64 = raw_b64.split(",", 1)[1]

    try:
        image_bytes = base64.b64decode(raw_b64, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid base64 image payload.",
        )

    pil_image = validate_and_open_image(image_bytes, mime_type, settings.max_upload_bytes)
    landmarker = _get_hand_landmarker()
    if landmarker is None:
        return _recognize_sign_with_gemini(
            pil_image,
            _landmarker_error or "MediaPipe HandLandmarker is unavailable.",
        )

    import mediapipe as mp

    rgb_array = np.asarray(pil_image, dtype=np.uint8)
    mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_array)
    detection = landmarker.detect(mp_image)

    if not detection.hand_landmarks:
        return SignRecognizeResponse(
            hand_detected=False,
            unsupported_reason=(
                "No hand detected. Place one hand clearly in bright lighting against a plain background."
            ),
        )

    hand_lms = detection.hand_landmarks[0]
    handedness = None
    if detection.handedness and detection.handedness[0]:
        handedness = detection.handedness[0][0].category_name

    gesture_id, text, confidence, finger_states = _classify_hand_landmarks(hand_lms)
    points = [
        HandLandmarkPoint(
            x=round(min(1.0, max(0.0, float(lm.x))), 4),
            y=round(min(1.0, max(0.0, float(lm.y))), 4),
        )
        for lm in hand_lms
    ]

    unsupported_reason = None
    if gesture_id is None:
        unsupported_reason = (
            "Hand landmarks detected, but posture does not match a supported static sign yet "
            "(supported: Open Palm, Fist, 1–4, Thumbs Up, OK, Call/Help)."
        )

    return SignRecognizeResponse(
        hand_detected=True,
        handedness=handedness,
        landmarks=points,
        recognized_gesture=gesture_id,
        corresponding_text=text,
        confidence=confidence,
        finger_states=finger_states,
        unsupported_reason=unsupported_reason,
    )
