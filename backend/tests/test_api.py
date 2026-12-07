import base64
import io
import unittest
import wave

import numpy as np
from fastapi import HTTPException
from PIL import Image

from app.main import app, health_check
from app.routes.auth import auth_status
from app.routes.hearing import hearing_status, transcribe_audio
from app.routes.safety import prepare_sos, safety_status
from app.routes.sign import convert_text_to_sign, list_isl_library, sign_status
from app.routes.vision import vision_status
from app.schemas.hearing import HearingTranscribeRequest
from app.schemas.safety import EmergencyLocation, EmergencyMessageRequest
from app.schemas.sign import SignTextToSignRequest
from app.services.vision_service import validate_and_open_image


class AccessOneBackendTests(unittest.TestCase):
    def test_01_openapi_routes_registered(self):
        paths = list(app.openapi()["paths"].keys())
        for expected in (
            "/health",
            "/api/v1/health",
            "/api/v1/auth/me",
            "/api/v1/vision/analyze",
            "/api/v1/vision/analyze-base64",
            "/api/v1/hearing/transcribe",
            "/api/v1/sign/library",
            "/api/v1/sign/text-to-sign",
            "/api/v1/sign/voice-to-sign",
            "/api/v1/sign/recognize",
            "/api/v1/safety/prepare-sos",
        ):
            self.assertIn(expected, paths)

    def test_02_health_and_module_statuses(self):
        health = health_check()
        self.assertEqual(health.status, "ok")
        self.assertEqual(health.service, "AccessOne AI Backend")

        for fn in (auth_status, vision_status, hearing_status, sign_status, safety_status):
            res = fn()
            self.assertTrue(len(res.stage_status) > 0)

    def test_03_vision_rejects_empty_and_unsupported_mime(self):
        with self.assertRaises(HTTPException) as ctx1:
            validate_and_open_image(b"", "image/jpeg", 10 * 1024 * 1024)
        self.assertEqual(ctx1.exception.status_code, 400)

        buf = io.BytesIO()
        Image.new("RGB", (16, 16), (0, 0, 0)).save(buf, format="PNG")
        with self.assertRaises(HTTPException) as ctx2:
            validate_and_open_image(buf.getvalue(), "application/pdf", 10 * 1024 * 1024)
        self.assertEqual(ctx2.exception.status_code, 400)

        img = validate_and_open_image(buf.getvalue(), "image/png", 10 * 1024 * 1024)
        self.assertEqual(img.mode, "RGB")

    def test_04_hearing_silence_dsp_skips_hallucination(self):
        sr = 16000
        pcm = np.zeros(int(sr * 0.5), dtype=np.int16)
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(pcm.tobytes())
        b64 = base64.b64encode(buf.getvalue()).decode()

        res = transcribe_audio(
            HearingTranscribeRequest(audio_base64=b64, mime_type="audio/wav", language="en-US")
        )
        self.assertEqual(res.transcript, "")
        self.assertEqual(res.sound_events[0].event_id, "ambient_quiet")

    def test_05_sign_isl_library_and_unsupported_phrase_flag(self):
        lib = list_isl_library()
        self.assertEqual(len(lib), 16)

        res = convert_text_to_sign(
            SignTextToSignRequest(text="Hello thank you tomorrow station")
        )
        self.assertEqual(len(res.matched_signs), 2)
        self.assertEqual(res.unsupported_tokens, ["tomorrow", "station"])
        self.assertTrue(res.is_partial_match)

    def test_06_safety_sos_enforces_confirmation_and_location_consent(self):
        with self.assertRaises(HTTPException) as ctx:
            prepare_sos(EmergencyMessageRequest(user_name="Student", user_confirmed=False))
        self.assertEqual(ctx.exception.status_code, 400)

        no_loc = prepare_sos(
            EmergencyMessageRequest(
                user_name="Student",
                contact_names=["Parent (+919999999999)"],
                location_consented=False,
                location=EmergencyLocation(latitude=17.385, longitude=78.4867),
                mode="test_simulation",
                user_confirmed=True,
            )
        )
        self.assertFalse(no_loc.location_included)
        self.assertEqual(no_loc.status, "confirmed_test")

        with_loc = prepare_sos(
            EmergencyMessageRequest(
                user_name="Student",
                contact_names=["Parent (+919999999999)"],
                location_consented=True,
                location=EmergencyLocation(latitude=17.385, longitude=78.4867),
                mode="live_sms_handoff",
                user_confirmed=True,
            )
        )
        self.assertTrue(with_loc.location_included)
        self.assertEqual(with_loc.status, "ready_for_device_sms")
        self.assertIn("https://maps.google.com/?q=17.385,78.4867", with_loc.generated_message)


if __name__ == "__main__":
    unittest.main(verbosity=2)
