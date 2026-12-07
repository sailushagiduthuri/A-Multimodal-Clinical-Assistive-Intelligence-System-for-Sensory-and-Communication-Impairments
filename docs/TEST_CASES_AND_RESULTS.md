# AccessOne AI — Test Cases & Observed Results

## 1. Automated Verification Summary

| Suite | Command | Observed Result |
|---|---|---|
| **Frontend TypeScript Check** | `cd frontend; npx tsc --noEmit` | Exit code `0` — zero TypeScript errors across all 15 screens, hooks, services, and components |
| **Backend Automated Suite** | `cd backend; .\.venv\Scripts\python.exe -m unittest discover -s tests -v` | `Ran 6 tests in 4.631s` — **OK** (all 6 test cases passed) |

---

## 2. Automated Backend & Security Test Cases (`backend/tests/test_api.py`)

| Test ID | Test Name | Verification Scope | Expected Outcome | Observed Result |
|---|---|---|---|---|
| **TC-01** | `test_01_openapi_routes_registered` | FastAPI OpenAPI route registry | All 11 core endpoints (`/health`, `/api/v1/auth/me`, `/vision/*`, `/hearing/transcribe`, `/sign/*`, `/safety/prepare-sos`) registered | **PASS** |
| **TC-02** | `test_02_health_and_module_statuses` | `/health` and all 5 module `/status` handlers | `health_check()` returns `status="ok"`; all modules return valid `stage_status` | **PASS** |
| **TC-03** | `test_03_vision_rejects_empty_and_unsupported_mime` | Image upload security validation | Empty bytes -> `400`; `application/pdf` -> `400`; valid PNG -> decoded `RGB` image | **PASS** |
| **TC-04** | `test_04_hearing_silence_dsp_skips_hallucination` | 16kHz silent WAV through FFmpeg + NumPy DSP | `transcript == ""` and `sound_events[0].event_id == "ambient_quiet"` | **PASS** |
| **TC-05** | `test_05_sign_isl_library_and_unsupported_phrase_flag` | Validated 16-sign ISL library & partial-phrase matching | Library count `16`; `"Hello thank you tomorrow station"` matches 2 signs and flags `["tomorrow", "station"]` | **PASS** |
| **TC-06** | `test_06_safety_sos_enforces_confirmation_and_location_consent` | Accidental-tap & GPS consent guards | `user_confirmed=False` -> `400`; `location_consented=False` -> `location_included=False`; `location_consented=True` -> Google Maps link included | **PASS** |

---

## 3. Earlier Live Integration Checks (Observed During Development)

| Check ID | Scope | Observed Output |
|---|---|---|
| **INT-01** | Vision OCR & Describe (`gemini-3.5-flash-lite` + `yolov8n.pt`) | Test image containing `"ACCESSONE AI TEST"` returned `extracted_text='ACCESSONE AI TEST'` and scene description; `yolov8n.pt` (6.2 MB) loaded cleanly |
| **INT-02** | Hearing Alert Tone DSP (`imageio-ffmpeg` + NumPy FFT + Gemini) | 1000Hz alert tone WAV returned `siren_tone` (`severity='critical'`, `confidence=0.92`, `should_vibrate=True`, `rms_db=-11.7`) |
| **INT-03** | Sign Recognition Fallback (`mediapipe` OS policy check) | Detected `WinError 4551` blocking unsigned `libmediapipe.dll` on Windows and automatically ran `gemini-3.5-flash-lite` static-sign fallback |

---

## 4. Manual Android Device Checklist (Expo Go)

| Screen / Module | Manual Test Action | Expected Behavior |
|---|---|---|
| **Splash & Dashboard** | Launch Expo Go; toggle Moon/Sun; tap all 4 module cards | Navy splash fades to 2×2 module dashboard; Light/Dark mode updates smoothly |
| **Accessibility Settings** | Switch Text Size to `Extra Large (1.3x)` & High Contrast ON | Preview card & Home Dashboard fonts/borders scale immediately |
| **Supabase Auth** | Register/Sign In on Login screen | Profile displays `Supabase Verified` and preferences sync to `profiles` table |
| **Vision AI** | Capture bottle/book in Objects, Read Text, and Describe | Bounding/position chips, OCR text, and `expo-speech` read-aloud playback work |
| **Hearing Assist** | Record speech in Single Clip & Start Live Captions | Large caption text updates; sharp knock/beep triggers visual alert + phone vibration |
| **Sign Bridge** | Test `"Hello tomorrow station"` + Capture hand gesture | Shows 2 ISL cards, flags unsupported words, and recognizes static hand sign |
| **Safety Assist** | Add contact, enable GPS consent, tap SOS → Cancel vs Confirm | Cancel aborts cleanly; Safe Test logs simulation; SMS Handoff opens phone SMS / Share sheet |
