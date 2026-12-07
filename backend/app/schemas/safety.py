from typing import Literal, Optional

from pydantic import BaseModel, Field

SafetyWorkflowMode = Literal["test_simulation", "live_sms_handoff"]


class EmergencyLocation(BaseModel):
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    accuracy_meters: Optional[float] = Field(default=None, ge=0.0)


class EmergencyMessageRequest(BaseModel):
    user_name: str = Field(..., min_length=1, max_length=100)
    contact_names: list[str] = Field(default_factory=list)
    custom_note: Optional[str] = Field(default=None, max_length=240)
    location_consented: bool = False
    location: Optional[EmergencyLocation] = None
    mode: SafetyWorkflowMode = "test_simulation"
    user_confirmed: bool = False


class EmergencyMessageResponse(BaseModel):
    status: Literal["confirmed_test", "ready_for_device_sms"]
    generated_message: str
    maps_link: Optional[str] = None
    location_included: bool
    contacts_targeted: list[str]
    safety_note: str
