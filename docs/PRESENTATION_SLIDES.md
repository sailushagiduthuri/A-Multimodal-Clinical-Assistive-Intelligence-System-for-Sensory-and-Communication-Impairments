# AccessOne AI — Presentation Slides & Viva Prep

## 14-Slide Presentation Outline

1. **Title Slide:** AccessOne AI — Intelligent Multimodal Assistive System (B.Tech Major Project).
2. **Problem Statement:** Fragmentation of accessibility apps, inconsistent high-contrast UX, and lack of honest safety boundaries.
3. **Project Objectives:** Four integrated assistive modules, 15 accessible screens, secure FastAPI + Supabase backend.
4. **Reference Study & Original Improvements:** Comparison with `ParmeetCS/accessone-ai` (monorepo split, Expo Router, Safety Assist module, bounded ISL/Vision disclaimers).
5. **System Architecture:** React Native/Expo client ↔ FastAPI REST API ↔ YOLOv8 / NumPy DSP / MediaPipe / Gemini ↔ Supabase RLS.
6. **UI/UX & Accessibility Design:** Navy/White/Light-Blue high-contrast palette, Dark/Light modes, `1.0x–1.3x` font scaling, `>= 48dp` targets, screen-reader labels.
7. **Database & Security Design:** 4 Supabase tables (`profiles`, `activity_logs`, `emergency_contacts`, `sos_events`), Row Level Security, SecureStore, ephemeral media handling.
8. **Module 1 — Vision AI:** Camera capture & upload, YOLOv8 spatial detection, Gemini OCR + scene description, `expo-speech` TTS.
9. **Module 2 — Hearing Assist:** Mono speech capture (`expo-audio`), FFmpeg normalization, NumPy FFT/crest-factor alerts, live resizable captions & vibration.
10. **Module 3 — Sign Bridge:** Validated 16-sign ISL starter library, Text/Speech → ISL, MediaPipe 21-landmark / Gemini fallback recognition, honest unsupported-word flagging.
11. **Module 4 — Safety Assist:** Trusted contacts, explicit GPS consent, 2-step SOS confirmation guard, Safe Test Mode vs SMS Handoff.
12. **Testing & Observed Results:** `tsc --noEmit` (`0` errors), 6/6 automated backend tests passing, live Expo Go Android verification.
13. **Limitations & Honest Engineering:** Windows DLL policy fallback, bounded ISL starter set, no autonomous navigation claims.
14. **Conclusion & Future Scope:** Offline edge ASR/TFLite, 3D ISL avatar, multilingual regional voices, Render/Docker cloud deployment.

---

## Common Viva / Technical Interview Questions & Crisp Answers

- **Q1: Why did you separate `frontend/` and `backend/` instead of calling Gemini directly from React Native?**
  - Calling Gemini from mobile would require exposing `GEMINI_API_KEY` inside the app bundle. Keeping it in FastAPI protects credentials, enforces file size/MIME validation, and enables Python ML models (YOLOv8, NumPy DSP, MediaPipe).
- **Q2: Why did you limit Sign Bridge to 16 validated ISL signs?**
  - Real Indian Sign Language has complex grammar and non-manual markers. Pretending arbitrary word-for-word translation is full ISL would mislead users; starting with a validated vocabulary and flagging unsupported words is honest, testable engineering.
- **Q3: How do you prevent accidental Emergency SOS triggers?**
  - Both UI and backend enforce a two-step confirmation (`user_confirmed=True`), Safe Test Mode is the default, GPS sharing requires an explicit consent switch, and live SMS opens the user's native composer for final review.
- **Q4: How is user data protected in Supabase?**
  - Session JWTs are stored in encrypted `expo-secure-store`, and PostgreSQL Row Level Security ensures every query checks `auth.uid() = user_id`.
