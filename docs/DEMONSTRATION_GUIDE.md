# AccessOne AI — Live Project Demonstration Guide

Use this 6-minute script during your final-year project viva or live demonstration.

---

## Pre-Demo Checklist (2 Minutes Before Viva)
1. Connect your laptop and Android phone to the **same Wi-Fi hotspot** (a mobile hotspot works reliably if college Wi-Fi blocks LAN ports).
2. Confirm your laptop IP matches `EXPO_PUBLIC_API_URL` in `frontend/.env` (`ipconfig` → IPv4 Address).
3. Start **Terminal 1 (FastAPI Backend)**:
   ```powershell
   cd "d:\AccessOne AI\backend"
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
   Verify `http://127.0.0.1:8000/docs` opens in Chrome/Edge.
4. Start **Terminal 2 (Expo Mobile App)**:
   ```powershell
   cd "d:\AccessOne AI\frontend"
   npx expo start --clear
   ```
   Scan the QR code in **Expo Go** on your Android phone.

---

## Live Demo Walkthrough (6 Minutes)

### Minute 1 — Splash, Dashboard & Accessibility Settings
- Open the app to show the **AccessOne AI** navy splash overlay fading into the **2×2 Home Dashboard** (**Vision AI**, **Hearing Assist**, **Sign Bridge**, **Safety Assist**).
- Toggle **Light / Dark Mode** in the top-right header.
- Open **Profile → Accessibility Settings**, change text scale to **Extra Large (1.3x)** and **High-Contrast Outlines**, and return to Dashboard to show live scaling.

### Minute 2 — Vision AI (Module 1)
- Open **Vision AI** → switch to **Read Text**, point the camera at a printed book/medicine label, and tap **Capture & Analyze**.
- Let the panel hear **Auto-Speak (`expo-speech`)** read the extracted text aloud.
- Switch to **Objects** and tap **Re-analyze** (or capture a bottle/cup/laptop) to show **YOLOv8** bounding detections with `left / center / right` positions.
- Mention clearly: *"Vision AI assists visual understanding and does not claim guaranteed obstacle avoidance."*

### Minute 3 — Hearing Assist (Module 2)
- Open **Hearing Assist** → tap **Single Clip**, speak a clear sentence for 3 seconds, and tap **Stop Clip** to show large readable captions.
- Tap **Start Live Captions** and clap sharply near the microphone to demonstrate the **visual sound alert banner** + **vibration alert**.

### Minute 4 — Sign Bridge (Module 3)
- Open **Sign Bridge → Text → ISL** and tap `"Hello tomorrow station"`.
- Point out how `"Hello"` maps to a validated ISL demonstration card while `"tomorrow, station"` are **honestly flagged as unsupported** (no fake full-ISL claim).
- Switch to **Sign → Text**, hold up a clear **Thumbs Up** or **Open Palm**, tap **Capture Sign**, and tap **Speak Recognized Text**.

### Minute 5 — Safety Assist (Module 4)
- Open **Safety Assist** (keep **Safe Test Mode** ON during viva!).
- Show **Trusted Emergency Contacts** and **Consented Location Sharing** (explicit toggle).
- Tap **EMERGENCY SOS** → point out the **2-step Confirmation Modal** → tap **Cancel** first (showing accidental-tap protection), then tap **EMERGENCY SOS → Confirm SOS** to generate a safe `TEST SIMULATION` log.

### Minute 6 — Backend Swagger Docs & Supabase Database
- Show `http://127.0.0.1:8000/docs` in the browser (all 16 REST endpoints documented automatically).
- Show Supabase **Table Editor** (`profiles`, `activity_logs`, `emergency_contacts`, `sos_events`) and highlight **Row Level Security**.
