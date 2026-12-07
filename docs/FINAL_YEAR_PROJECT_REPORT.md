# AccessOne AI — Intelligent Multimodal Assistive System
## B.Tech Final-Year Major Project Report

---

### Abstract
People with visual, hearing, speech, and mobility-related accessibility needs often rely on disconnected single-purpose applications for reading printed text, viewing live captions, practicing sign language, and notifying caregivers during emergencies. **AccessOne AI** addresses this fragmentation by integrating four core assistive modules—**Vision AI**, **Hearing Assist**, **Sign Bridge**, and **Safety Assist**—inside one unified, accessible Android application built with React Native (Expo SDK 58, TypeScript, Expo Router) and backed by a modular Python FastAPI REST API, Google Gemini multimodal AI, Ultralytics YOLOv8, MediaPipe, and Supabase PostgreSQL with Row Level Security (RLS). Emphasizing honest AI boundaries, privacy by design, and high-contrast accessible UI patterns, the platform demonstrates an end-to-end deployable assistive system suitable for real-world evaluation.

---

### Chapter 1: Introduction
1. **Background:** Assistive mobile technologies significantly improve independence in daily activities such as reading medicine labels, following spoken conversations, bridging sign-language communication, and reaching emergency contacts.
2. **Problem Statement:** Existing assistive tools are typically siloed across separate apps, lack consistent screen-reader-friendly typography/contrast controls, or overstate unverified AI safety guarantees (such as unsafe autonomous navigation claims or unvalidated full sign-language translation).
3. **Objectives:**
   - Design a single high-contrast, responsive Android mobile application with 15 structured screens and accessible touch targets (`>= 48dp`).
   - Build four functional AI/sensor modules: **Vision AI**, **Hearing Assist**, **Sign Bridge**, and **Safety Assist**.
   - Implement a modular **FastAPI** backend with input validation, ephemeral media processing, and Swagger documentation.
   - Secure user data using **Supabase Authentication**, **Expo SecureStore**, and **PostgreSQL Row Level Security**.

---

### Chapter 2: Reference Study & Architectural Improvements
Functional inspiration was drawn from the open-source reference project `ParmeetCS/accessone-ai`. While studying the reference architecture, several structural and ethical improvements were designed into this original implementation:
- **Repository Separation:** Isolated `frontend/` (Expo Router TypeScript) from `backend/` (modular FastAPI `routes/`, `services/`, `schemas/`, `database/`, `utils/`).
- **File-Based Routing:** Replaced manual React Navigation boilerplate with **Expo Router** typed routes supporting all 15 application screens.
- **Dedicated Safety Assist Module:** Elevated emergency contact management, consented GPS location sharing, and two-step confirmed SOS workflows into a dedicated fourth dashboard module.
- **Conservative Safety & Scope Guardrails:** Removed unsafe "walking navigation" claims from Vision AI and bounded Sign Bridge to a validated 16-sign ISL starter vocabulary with explicit unsupported-word flagging.

---

### Chapter 3: System Requirements & Technology Stack
- **Mobile Frontend:** React Native `0.88`, Expo SDK `58`, TypeScript, Expo Router, `expo-camera`, `expo-image-picker`, `expo-audio`, `expo-speech`, `expo-location`, `expo-haptics`, `expo-secure-store`, `lucide-react-native`, `react-native-svg`.
- **Backend API:** Python `3.14`, FastAPI, Uvicorn, Pydantic v2, `httpx`.
- **AI / ML & Signal Processing:** Google Gemini (`gemini-3.5-flash-lite`), Ultralytics YOLOv8n (`yolov8n.pt`), Google MediaPipe (`HandLandmarker`), `imageio-ffmpeg`, NumPy FFT/transient DSP.
- **Database & Authentication:** Supabase PostgreSQL, Supabase Auth JWT verification, Row Level Security (RLS).

---

### Chapter 4: System Design & Module Implementation
*(See [ARCHITECTURE_AND_UML.md](ARCHITECTURE_AND_UML.md) for full System Architecture, ER Schema, Use Case, Sequence, and Class diagrams.)*

1. **Module 1 — Vision AI:** Supports live camera capture and gallery upload in three modes (`Describe`, `Read Text (OCR)`, `Objects`). Uploaded images are validated in memory (JPEG/PNG/WebP, max 10 MB, never persisted to disk), analyzed by YOLOv8n (horizontal spatial mapping: `left`, `center`, `right`) and Gemini 3.5 Flash Lite, and read aloud via `expo-speech`.
2. **Module 2 — Hearing Assist:** Captures mono AAC/M4A speech (`44100 Hz`, 1 channel) via `expo-audio` in single-clip or rolling 3.8-second live caption mode. The backend normalizes clips to 16kHz mono WAV via `imageio-ffmpeg`, runs NumPy FFT & crest-factor sound classification (alarm, siren, sharp knock, horn, voice), transcribes speech with Gemini, and triggers visual banners plus device vibration.
3. **Module 3 — Sign Bridge:** Provides a curated 16-sign Indian Sign Language (ISL) starter library (`Greetings`, `Daily Needs`, `Emergency`, `Numbers`), Text-to-ISL and Speech-to-ISL demonstration matching with explicit unsupported-token reporting, and Sign-to-Text static gesture recognition via MediaPipe 21-landmark classification (with automatic Gemini Vision fallback when Windows OS Application Control blocks unsigned native DLLs).
4. **Module 4 — Safety Assist:** Implements trusted emergency contact CRUD in Supabase, explicit `expo-location` permission and GPS consent switches, a mandatory two-step confirmation modal (`user_confirmed=True` enforced on both client and FastAPI), Safe Test Simulation mode, and native SMS/Share-sheet handoff.

---

### Chapter 5: Security & Privacy Architecture
- **No Hardcoded Secrets:** API keys reside strictly in `.env` files excluded by `.gitignore`; `GEMINI_API_KEY` stays exclusively on the FastAPI backend.
- **Token Protection:** Supabase session tokens are stored in encrypted `expo-secure-store` on native Android/iOS; FastAPI verifies Bearer tokens via Supabase `/auth/v1/user`.
- **Row Level Security:** Every PostgreSQL table (`profiles`, `activity_logs`, `emergency_contacts`, `sos_events`) enforces `auth.uid() = id` or `auth.uid() = user_id`.
- **Ephemeral Media Processing:** Camera photos and microphone clips are processed in memory or auto-wiped temporary buffers and never permanently stored.

---

### Chapter 6: Testing & Results
All frontend TypeScript checks (`npx tsc --noEmit` -> `0` errors) and automated backend unit/API validation tests (`6/6` passing in `4.631s` via `unittest`) succeeded, along with live end-to-end checks on Vision OCR, YOLOv8 object detection, Hearing DSP tone classification, Sign Bridge ISL matching, and Safety SOS confirmation guards. *(Detailed test matrix in [TEST_CASES_AND_RESULTS.md](TEST_CASES_AND_RESULTS.md).)*

---

### Chapter 7: Limitations, Ethical Considerations & Future Scope
- **Current Limitations:** Dynamic multi-word continuous ISL video translation requires larger temporal sign datasets; Windows Smart App Control on consumer laptops blocks unsigned `libmediapipe.dll` (handled via cloud vision fallback; Linux/Docker deployment runs MediaPipe natively).
- **Future Scope:** On-device quantized Whisper/TFLite models for offline inference, animated 3D ISL avatar playback, regional Indian language UI/TTS expansion, and cloud deployment via Docker/Render.

---

### References
1. Reference Architecture: `https://github.com/ParmeetCS/accessone-ai`
2. Expo & Expo Router Documentation: `https://docs.expo.dev`
3. FastAPI Documentation: `https://fastapi.tiangolo.com`
4. Supabase PostgreSQL & RLS Documentation: `https://supabase.com/docs`
5. Google Gemini API & MediaPipe Tasks Documentation: `https://ai.google.dev`
6. Ultralytics YOLOv8 Documentation: `https://docs.ultralytics.com`
