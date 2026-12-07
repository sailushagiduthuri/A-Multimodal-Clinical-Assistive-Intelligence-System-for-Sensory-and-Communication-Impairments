from typing import Literal

from pydantic import BaseModel, Field

SoundAlertSeverity = Literal["info", "warning", "critical"]


class HearingTranscribeRequest(BaseModel):
    audio_base64: str = Field(..., min_length=16)
    mime_type: str = "audio/mp4"
    language: str = "en-US"


class SoundEvent(BaseModel):
    event_id: str
    label: str
    severity: SoundAlertSeverity
    confidence: float = Field(ge=0.0, le=1.0)
    should_vibrate: bool = False


class HearingTranscribeResponse(BaseModel):
    transcript: str
    language: str
    sound_events: list[SoundEvent] = Field(default_factory=list)
    rms_db: float
    peak_db: float
    engines_used: list[str] = Field(default_factory=list)
