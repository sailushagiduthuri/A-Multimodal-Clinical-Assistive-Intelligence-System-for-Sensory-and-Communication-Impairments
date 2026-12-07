from typing import Literal, Optional

from pydantic import BaseModel, Field

VisionMode = Literal["describe", "objects", "ocr"]
SpatialPosition = Literal["left", "center", "right"]


class DetectedObject(BaseModel):
    label: str
    confidence: float = Field(ge=0.0, le=1.0)
    position: SpatialPosition


class VisionBase64Request(BaseModel):
    image_base64: str = Field(..., min_length=16)
    mime_type: str = "image/jpeg"
    mode: VisionMode = "describe"


class VisionAnalysisResponse(BaseModel):
    mode: VisionMode
    summary: str
    extracted_text: Optional[str] = None
    detected_objects: list[DetectedObject] = Field(default_factory=list)
    engines_used: list[str] = Field(default_factory=list)
    disclaimer: str = (
        "Vision AI assists with visual understanding and reading text, "
        "and does not guarantee safe navigation or obstacle avoidance."
    )
