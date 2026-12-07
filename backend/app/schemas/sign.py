from typing import Literal, Optional

from pydantic import BaseModel, Field

ISLCategory = Literal["Greetings", "Daily Needs", "Emergency", "Numbers"]


class ISLSignDemo(BaseModel):
    sign_id: str
    gloss: str
    display_title: str
    category: ISLCategory
    handshape: str
    steps: list[str]
    aliases: list[str]
    gesture_pose_key: str
    supported_for_recognition: bool = False


class SignTextToSignRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500)


class SignTextToSignResponse(BaseModel):
    input_text: str
    matched_signs: list[ISLSignDemo]
    unsupported_tokens: list[str]
    is_partial_match: bool
    coverage_notice: str


class SignVoiceToSignRequest(BaseModel):
    audio_base64: str = Field(..., min_length=16)
    mime_type: str = "audio/mp4"
    language: str = "en-US"


class SignVoiceToSignResponse(BaseModel):
    transcript: str
    language: str
    matched_signs: list[ISLSignDemo]
    unsupported_tokens: list[str]
    is_partial_match: bool
    coverage_notice: str


class HandLandmarkPoint(BaseModel):
    x: float = Field(ge=0.0, le=1.0)
    y: float = Field(ge=0.0, le=1.0)


class SignRecognizeRequest(BaseModel):
    image_base64: str = Field(..., min_length=16)
    mime_type: str = "image/jpeg"


class SignRecognizeResponse(BaseModel):
    hand_detected: bool
    handedness: Optional[str] = None
    landmarks: list[HandLandmarkPoint] = Field(default_factory=list)
    recognized_gesture: Optional[str] = None
    corresponding_text: Optional[str] = None
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    finger_states: dict[str, bool] = Field(default_factory=dict)
    unsupported_reason: Optional[str] = None
    engine: str = "mediapipe-hand-landmarker"
