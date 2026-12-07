# AccessOne AI — System Architecture, Database Schema & UML Diagrams

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Client["Mobile Frontend (React Native + Expo SDK 58 + Expo Router)"]
        UI["Accessible UI\n(Navy/White/Light-Blue · Dark & Light Mode · Font Scale)"]
        Screens["15 Screens\n(Splash, Onboarding, Auth, Dashboard, 4 Modules, Profile, Settings, Accessibility, History, About)"]
        HW["Expo Hardware APIs\n(expo-camera, expo-audio, expo-speech, expo-location, expo-haptics)"]
        Ctx["State & Services\n(AccessibilityProvider, Supabase JS + SecureStore, REST Clients)"]
    end

    subgraph Backend["FastAPI Modular Backend (Python)"]
        API["REST Gateway & Validation\n(app/main.py, CORS, Swagger /docs)"]
        VisionSvc["Vision Service\n(YOLOv8n + Gemini Vision OCR/Describe)"]
        HearingSvc["Hearing Service\n(FFmpeg WAV + NumPy FFT DSP + Gemini Audio)"]
        SignSvc["Sign Service\n(16-Sign ISL Matcher + MediaPipe / Gemini Fallback)"]
        SafetySvc["Safety Service\n(2-Step Confirmation Guard + GPS Consent Builder)"]
    end

    subgraph Cloud["Cloud & External Services"]
        Supabase["Supabase\n(Auth JWT, PostgreSQL, Row Level Security)"]
        Gemini["Google Gemini API\n(gemini-3.5-flash-lite / gemini-3.5-flash)"]
    end

    Client <-->|"HTTPS / JSON REST"| API
    Client <-->|"Auth & RLS Queries"| Supabase
    API --> VisionSvc
    API --> HearingSvc
    API --> SignSvc
    API --> SafetySvc
    API -.->|"Bearer Token Verify"| Supabase
    VisionSvc <-->|"Multimodal Inference"| Gemini
    HearingSvc <-->|"Speech Transcription"| Gemini
    SignSvc <-->|"Voice-to-Sign & Fallback"| Gemini
```

---

## 2. Database Entity-Relationship (ER) Schema

All tables live in `public` schema on Supabase PostgreSQL with **Row Level Security (RLS)** enabled (`auth.uid() = id` or `auth.uid() = user_id`).

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "auto-created via trigger"
    AUTH_USERS ||--o{ ACTIVITY_LOGS : "owns"
    AUTH_USERS ||--o{ EMERGENCY_CONTACTS : "manages"
    AUTH_USERS ||--o{ SOS_EVENTS : "logs"

    AUTH_USERS {
        uuid id PK
        string email
    }

    PROFILES {
        uuid id PK,FK
        text full_name
        text email
        text_array primary_needs
        text font_preset
        boolean high_contrast
        boolean voice_feedback_enabled
        boolean haptic_alerts_enabled
        boolean onboarding_completed
        timestamptz created_at
        timestamptz updated_at
    }

    ACTIVITY_LOGS {
        uuid id PK
        uuid user_id FK
        text module_id
        text action_type
        text summary
        jsonb metadata
        timestamptz created_at
    }

    EMERGENCY_CONTACTS {
        uuid id PK
        uuid user_id FK
        text contact_name
        text relationship
        text phone_number
        boolean is_primary
        timestamptz created_at
    }

    SOS_EVENTS {
        uuid id PK
        uuid user_id FK
        text status
        text message_preview
        boolean location_shared
        double latitude
        double longitude
        timestamptz created_at
    }
```

---

## 3. Use Case Overview

```mermaid
flowchart LR
    VUser["Blind / Low-Vision User"] --> UC1["Capture or Upload Image (Vision AI)"]
    VUser --> UC2["Listen to OCR & Scene Description (TTS)"]
    HUser["Deaf / Hard-of-Hearing User"] --> UC3["Read Live Speech Captions (Hearing Assist)"]
    HUser --> UC4["Receive Visual & Vibration Sound Alerts"]
    SUser["Sign Language / Speech User"] --> UC5["View Validated ISL Demos from Text or Speech"]
    SUser --> UC6["Recognize Static Hand Signs to Text & Voice"]
    AllUsers["Any Assisted User"] --> UC7["Configure Font Scale & Dark/Light Mode"]
    AllUsers --> UC8["Trigger 2-Step Confirmed SOS & Contacts"]
```

---

## 4. Sequence Diagrams

### 4.1 Vision AI & Hearing Assist Multimodal Flow

```mermaid
sequenceDiagram
    actor User
    participant App as Expo Mobile App
    participant API as FastAPI Backend
    participant AI as YOLOv8 / NumPy DSP / Gemini
    participant DB as Supabase RLS

    User->>App: Capture photo or record 3.8s audio
    App->>API: POST /api/v1/vision/analyze-base64 or /hearing/transcribe
    API->>API: Validate MIME type & max size (10 MB)
    API->>AI: Process image or 16kHz normalized WAV in memory
    AI-->>API: Objects / OCR text / Captions / Sound events
    API-->>App: Structured JSON response
    App-->>User: Display result + Speak aloud (TTS) or Vibrate alert
    App->>DB: Insert summary into activity_logs (optional, if signed in)
```

### 4.2 Safety Assist Confirmed SOS Workflow

```mermaid
sequenceDiagram
    actor User
    participant Screen as SafetyScreen
    participant Modal as Confirmation Modal
    participant API as FastAPI /safety/prepare-sos
    participant SMS as Native SMS / Share Sheet

    User->>Screen: Tap EMERGENCY SOS
    Screen->>Modal: Open 2-step confirmation guard
    alt User taps Cancel
        Modal-->>Screen: Abort safely (no alert generated)
    else User taps Confirm SOS
        Modal->>Screen: Check explicit locationConsent toggle
        Screen->>API: POST /prepare-sos (user_confirmed=true, mode, optional GPS)
        API-->>Screen: Formatted SOS message + optional Google Maps URL
        alt Safe Test Mode
            Screen-->>User: Display TEST SIMULATION preview & log sos_events
        else SMS Handoff Mode
            Screen->>SMS: Open device SMS composer / Share sheet for manual Send
        end
    end
```

---

## 5. Backend Component Class Diagram

```mermaid
classDiagram
    class Settings {
        +str app_name
        +int max_upload_mb
        +str gemini_api_key
        +str supabase_url
        +str supabase_anon_key
    }
    class VisionService {
        +validate_and_open_image()
        +analyze_vision_image()
    }
    class SpeechService {
        +transcribe_and_analyze_audio()
        +_analyze_pcm_dsp()
    }
    class SignService {
        +get_isl_library()
        +text_to_isl_demonstrations()
        +voice_to_isl_demonstrations()
        +recognize_sign_from_image()
    }
    class NotificationService {
        +prepare_sos_workflow()
    }

    VisionService --> Settings
    SpeechService --> Settings
    SignService --> SpeechService
    NotificationService --> Settings
```
