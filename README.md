# AccessOne AI — Intelligent Multimodal Assistive System

An accessible mobile application and modular AI backend designed to support users with visual, hearing, speech, and safety assistance needs.

> **B.Tech Final-Year Major Project** — Original modular implementation using React Native (Expo SDK 58 + Expo Router + TypeScript), FastAPI (Python), YOLOv8, MediaPipe, Google Gemini API, and Supabase (PostgreSQL + Auth + RLS).

---

## Core Modules

1. **Vision AI (`VisionScreen`)**
   - Camera capture (`expo-camera`) & gallery image upload (`expo-image-picker`)
   - Everyday object detection with horizontal left/center/right spatial cues (**YOLOv8n**)
   - Natural-language scene description & document OCR (**Google Gemini 3.5 Flash Lite**)
   - Read-aloud speech output (`expo-speech`) and haptic feedback (`expo-haptics`)
   - *Safety boundary:* Assists visual understanding and reading; does **not** guarantee safe navigation or obstacle avoidance.

2. **Hearing Assist (`HearingScreen`)**
   - Permission-based microphone capture (`expo-audio` mono speech preset)
   - Near-real-time rolling live captions (~3.8s chunks) & single-clip transcription
   - Real **NumPy FFT & crest-factor DSP** environmental sound classifier + Gemini Audio context
   - Visual alert banners, device vibration alerts, and adjustable caption sizes (`MD` / `LG` / `XL`)

3. **Sign Bridge (`SignBridgeScreen`)**
   - Priority support for **Indian Sign Language (ISL)** using a curated **16-sign validated starter library**
   - **Text → ISL**, **Speech → ISL**, **Sign → Text** (MediaPipe 21-landmark detection with automatic Gemini Vision static-sign fallback when OS policy blocks unsigned native DLLs), and browsable **Library**
   - *Scope transparency:* Unsupported phrases and postures are explicitly flagged rather than guessed.

4. **Safety Assist (`SafetyScreen`)**
   - **EMERGENCY SOS** workflow guarded by a **2-step confirmation modal**
   - **Safe Test Mode** (default — never dispatches real alerts during testing) and **SMS Handoff Mode** (opens native Android SMS / Share sheet for manual user review)
   - Trusted emergency contacts & SOS event history synced to **Supabase** with Row Level Security
   - Explicit user-consented GPS location sharing (`expo-location`)

---

## Project Structure

```text
AccessOne AI/
├── frontend/                         # React Native + Expo SDK 58 + TypeScript
│   ├── app.json                      # App metadata, permissions & icons
│   ├── package.json
│   └── src/
│       ├── app/                      # Expo Router routes (15 screens across tabs & stack)
│       ├── components/               # Reusable accessible UI components & SVG diagrams
│       ├── constants/                # High-contrast navy/white/light-blue theme & modules
│       ├── hooks/                    # Theme & Accessibility/Auth context providers
│       ├── navigation/               # Bottom tab navigator (Dashboard, History, Profile)
│       ├── screens/                  # Screen implementations
│       ├── services/                 # FastAPI & Supabase API clients
│       ├── types/                    # TypeScript interfaces
│       └── utils/                    # Validation helpers
├── backend/                          # Modular FastAPI REST API
│   ├── app/
│   │   ├── main.py                   # FastAPI entry, CORS, Swagger (/docs), error handling
│   │   ├── config.py                 # Pydantic Settings (.env loader)
│   │   ├── database/                 # Supabase Bearer JWT verification
│   │   ├── models/                   # MediaPipe hand_landmarker.task (gitignored)
│   │   ├── routes/                   # auth.py, vision.py, hearing.py, sign.py, safety.py
│   │   ├── schemas/                  # Pydantic request/response models
│   │   ├── services/                 # Vision, Speech/DSP, ISL/MediaPipe, Safety services
│   │   └── utils/                    # Secret-safe structured logger
│   ├── tests/                        # Automated FastAPI TestClient suite (test_api.py)
│   ├── requirements.txt
│   └── .env.example
├── supabase/
│   ├── migrations/001_accessone_schema.sql
│   └── README.md
└── docs/
    ├── ARCHITECTURE_AND_UML.md
    ├── TEST_CASES_AND_RESULTS.md
    ├── FINAL_YEAR_PROJECT_REPORT.md
    ├── PRESENTATION_SLIDES.md
    └── DEMONSTRATION_GUIDE.md
```

---

## Setup & Running Instructions

### 1. Supabase Database Setup
1. Create a Supabase project and run [001_accessone_schema.sql](supabase/migrations/001_accessone_schema.sql) in the **SQL Editor**.
2. Copy your Project URL and `anon public` key.

### 2. Environment Variables
- Copy `backend/.env.example` to `backend/.env` and set `GEMINI_API_KEY`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`.
- Copy `frontend/.env.example` to `frontend/.env` and set `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL`, and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

### 3. Start the FastAPI Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
- Swagger API docs: `http://127.0.0.1:8000/docs`

### 4. Start the Expo Mobile App
```powershell
cd frontend
npm install
npx tsc --noEmit
npx expo start --clear
```
- Scan the QR code using **Expo Go** on Android (connected to the same Wi-Fi network).

---

## Key REST API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Backend health check |
| `GET` | `/api/v1/auth/me` | Verify Supabase Bearer JWT |
| `POST` | `/api/v1/vision/analyze` | Multipart image upload (Describe / OCR / Objects) |
| `POST` | `/api/v1/vision/analyze-base64` | Base64 JSON image analysis for Expo clients |
| `POST` | `/api/v1/hearing/transcribe` | Speech transcription + NumPy DSP sound events |
| `GET` | `/api/v1/sign/library` | Validated 16-sign ISL starter vocabulary |
| `POST` | `/api/v1/sign/text-to-sign` | Text → validated ISL demos + unsupported word check |
| `POST` | `/api/v1/sign/voice-to-sign` | Speech → validated ISL demos |
| `POST` | `/api/v1/sign/recognize` | Hand gesture recognition (MediaPipe / Gemini fallback) |
| `POST` | `/api/v1/safety/prepare-sos` | Confirmed SOS message builder with location consent guard |

---

## Attribution & Ethics
- Functional inspiration attributed to [ParmeetCS/accessone-ai](https://github.com/ParmeetCS/accessone-ai), redesigned from scratch with clean `frontend/` + `backend/` separation, Expo Router, dedicated Safety Assist module, and explicit safety/scope boundaries.
- Built with React Native, Expo, FastAPI, Google Gemini API, Ultralytics YOLOv8, Google MediaPipe, and Supabase.
