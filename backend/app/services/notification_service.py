from fastapi import HTTPException, status

from app.schemas.common import ModuleStatusResponse
from app.schemas.safety import EmergencyMessageRequest, EmergencyMessageResponse
from app.utils.logger import get_logger

logger = get_logger("accessone.safety")


def get_safety_status() -> ModuleStatusResponse:
    return ModuleStatusResponse(
        module="safety",
        stage_status="ready",
        ready_for_inference=True,
        required_external_services=[
            "Supabase RLS tables (emergency_contacts & sos_events)",
            "expo-location (user-consented GPS coordinates)",
        ],
        notes=(
            "Safety Assist endpoint POST /api/v1/safety/prepare-sos enforces explicit user "
            "confirmation and location consent before generating any emergency message."
        ),
    )


def prepare_sos_workflow(payload: EmergencyMessageRequest) -> EmergencyMessageResponse:
    if not payload.user_confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit user confirmation is required before preparing an SOS workflow.",
        )

    clean_name = payload.user_name.strip() or "AccessOne User"
    contacts = [c.strip() for c in payload.contact_names if c.strip()]

    maps_link = None
    location_included = False
    if payload.location_consented and payload.location is not None:
        lat = round(payload.location.latitude, 6)
        lon = round(payload.location.longitude, 6)
        maps_link = f"https://maps.google.com/?q={lat},{lon}"
        location_included = True

    lines = [
        f"EMERGENCY SOS ALERT from {clean_name} (via AccessOne AI).",
        "I may need immediate assistance. Please check on me.",
    ]
    if payload.custom_note and payload.custom_note.strip():
        lines.append(f"Note: {payload.custom_note.strip()}")
    if location_included and maps_link:
        lines.append(f"Approximate location (shared with consent): {maps_link}")
    else:
        lines.append("Location was not shared.")

    if payload.mode == "test_simulation":
        lines.append("[TEST SIMULATION - No real emergency alert dispatched]")
        workflow_status = "confirmed_test"
        safety_note = (
            "Test simulation completed safely. No real SMS or emergency dispatch was sent."
        )
    else:
        workflow_status = "ready_for_device_sms"
        safety_note = (
            "Message prepared for your device SMS app. Nothing is sent until you tap Send in SMS."
        )

    logger.info(
        "Prepared SOS workflow mode=%s contacts=%d location_included=%s",
        payload.mode,
        len(contacts),
        location_included,
    )

    return EmergencyMessageResponse(
        status=workflow_status,
        generated_message="\n".join(lines),
        maps_link=maps_link,
        location_included=location_included,
        contacts_targeted=contacts,
        safety_note=safety_note,
    )
