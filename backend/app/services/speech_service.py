import base64
import binascii
import importlib.util
import json
import math
import subprocess
import tempfile
import wave
from pathlib import Path
from typing import Optional

import numpy as np
from fastapi import HTTPException, status

from app.config import get_settings
from app.schemas.common import ModuleStatusResponse
from app.schemas.hearing import HearingTranscribeResponse, SoundEvent
from app.utils.logger import get_logger

logger = get_logger("accessone.hearing")

ALLOWED_AUDIO_TYPES = {
    "audio/mp4",
    "audio/m4a",
    "audio/x-m4a",
    "audio/aac",
    "audio/wav",
    "audio/x-wav",
    "audio/webm",
    "audio/3gpp",
    "audio/ogg",
    "audio/mpeg",
}

EXTENSION_BY_MIME = {
    "audio/mp4": ".m4a",
    "audio/m4a": ".m4a",
    "audio/x-m4a": ".m4a",
    "audio/aac": ".aac",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/webm": ".webm",
    "audio/3gpp": ".3gp",
    "audio/ogg": ".ogg",
    "audio/mpeg": ".mp3",
}

GEMINI_AUDIO_MODELS = ("gemini-3.5-flash-lite", "gemini-3.5-flash")


def _is_ffmpeg_available() -> bool:
    return importlib.util.find_spec("imageio_ffmpeg") is not None


def get_speech_status() -> ModuleStatusResponse:
    settings = get_settings()
    gemini_ready = bool(settings.gemini_api_key.strip())
    ffmpeg_ready = _is_ffmpeg_available()
    return ModuleStatusResponse(
        module="hearing",
        stage_status="ready" if (gemini_ready and ffmpeg_ready) else "awaiting_env_keys",
        ready_for_inference=gemini_ready and ffmpeg_ready,
        required_external_services=[
            "GEMINI_API_KEY (speech transcription & sound context)",
            "imageio-ffmpeg (audio format conversion to 16kHz mono WAV)",
        ],
        notes=(
            "Hearing Assist endpoint POST /api/v1/hearing/transcribe converts audio in temporary "
            "memory/storage (auto-deleted immediately), runs NumPy DSP sound classification, and "
            "transcribes speech."
        ),
    )


def _decode_audio_to_wav_bytes(audio_bytes: bytes, mime_type: str) -> bytes:
    """Converts uploaded audio bytes into 16kHz mono PCM WAV inside a temporary directory."""
    clean_mime = mime_type.split(";")[0].strip().lower()
    if clean_mime and clean_mime not in ALLOWED_AUDIO_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format: {clean_mime}.",
        )

    ext = EXTENSION_BY_MIME.get(clean_mime, ".m4a")

    try:
        import imageio_ffmpeg

        ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="imageio-ffmpeg is not installed on the backend.",
        )

    with tempfile.TemporaryDirectory() as tmpdir:
        src_path = Path(tmpdir) / f"input{ext}"
        wav_path = Path(tmpdir) / "normalized.wav"
        src_path.write_bytes(audio_bytes)

        proc = subprocess.run(
            [
                ffmpeg_exe,
                "-y",
                "-i",
                str(src_path),
                "-ac",
                "1",
                "-ar",
                "16000",
                "-sample_fmt",
                "s16",
                str(wav_path),
            ],
            capture_output=True,
            timeout=15,
        )

        if proc.returncode != 0 or not wav_path.exists():
            stderr_tail = proc.stderr.decode("utf-8", errors="ignore").strip().splitlines()
            reason = stderr_tail[-1] if stderr_tail else "unknown ffmpeg error"
            logger.warning(
                "Audio decode failed (bytes=%d, mime=%s, header=%s): %s",
                len(audio_bytes),
                clean_mime,
                audio_bytes[:8].hex(),
                reason[:140],
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Could not decode audio clip ({len(audio_bytes)} bytes, {clean_mime}). Record for at least 1 second and try again.",
            )

        return wav_path.read_bytes()


def _analyze_pcm_dsp(wav_bytes: bytes) -> tuple[list[SoundEvent], float, float]:
    """Runs real FFT & transient crest-factor acoustic analysis on 16kHz mono PCM WAV."""
    with wave.open(PathLikeBytes(wav_bytes), "rb") as wf:
        sample_rate = wf.getframerate()
        n_frames = wf.getnframes()
        raw_frames = wf.readframes(n_frames)

    if not raw_frames:
        return [], -90.0, -90.0

    samples = np.frombuffer(raw_frames, dtype=np.int16).astype(np.float32) / 32768.0
    if samples.size == 0:
        return [], -90.0, -90.0

    rms = float(np.sqrt(np.mean(samples * samples)) + 1e-9)
    peak = float(np.max(np.abs(samples)) + 1e-9)
    rms_db = round(max(-90.0, 20.0 * math.log10(rms)), 1)
    peak_db = round(max(-90.0, 20.0 * math.log10(peak)), 1)
    crest_factor = peak / rms

    events: list[SoundEvent] = []

    if rms_db < -50.0:
        return [
            SoundEvent(
                event_id="ambient_quiet",
                label="Quiet / Low Ambient Sound",
                severity="info",
                confidence=0.85,
                should_vibrate=False,
            )
        ], rms_db, peak_db

    # Spectral energy across diagnostic frequency bands
    window = np.hanning(samples.size)
    spectrum = np.abs(np.fft.rfft(samples * window))
    freqs = np.fft.rfftfreq(samples.size, d=1.0 / max(1, sample_rate))
    total_energy = float(np.sum(spectrum * spectrum) + 1e-9)

    def band_ratio(low_hz: float, high_hz: float) -> float:
        mask = (freqs >= low_hz) & (freqs <= high_hz)
        return float(np.sum(spectrum[mask] ** 2)) / total_energy

    alarm_ratio = band_ratio(2500.0, 3800.0)
    siren_ratio = band_ratio(650.0, 1700.0)
    horn_ratio = band_ratio(280.0, 650.0)
    speech_ratio = band_ratio(300.0, 2800.0)

    if alarm_ratio > 0.35 and rms_db > -34.0:
        events.append(
            SoundEvent(
                event_id="high_pitch_alarm",
                label="High-Pitch Alarm / Beep",
                severity="critical",
                confidence=round(min(0.95, 0.55 + alarm_ratio * 0.6), 2),
                should_vibrate=True,
            )
        )

    if siren_ratio > 0.45 and rms_db > -34.0:
        events.append(
            SoundEvent(
                event_id="siren_tone",
                label="Sustained Siren / Alert Tone",
                severity="critical",
                confidence=round(min(0.92, 0.50 + siren_ratio * 0.5), 2),
                should_vibrate=True,
            )
        )

    if crest_factor > 6.5 and peak_db > -18.0:
        events.append(
            SoundEvent(
                event_id="sharp_knock",
                label="Sharp Knock / Impact Sound",
                severity="warning",
                confidence=0.78,
                should_vibrate=True,
            )
        )

    if horn_ratio > 0.38 and rms_db > -30.0:
        events.append(
            SoundEvent(
                event_id="vehicle_horn",
                label="Low-Mid Horn / Traffic Sound",
                severity="warning",
                confidence=round(min(0.88, 0.48 + horn_ratio * 0.5), 2),
                should_vibrate=True,
            )
        )

    if not events and speech_ratio > 0.30 and rms_db > -42.0:
        events.append(
            SoundEvent(
                event_id="voice_activity",
                label="Voice / Speech Activity",
                severity="info",
                confidence=0.75,
                should_vibrate=False,
            )
        )

    return events, rms_db, peak_db


class PathLikeBytes:
    """Minimal seekable binary buffer wrapper for wave.open without writing to disk."""

    def __init__(self, data: bytes):
        import io

        self._buf = io.BytesIO(data)

    def read(self, n: int = -1) -> bytes:
        return self._buf.read(n)

    def seek(self, offset: int, whence: int = 0) -> int:
        return self._buf.seek(offset, whence)

    def tell(self) -> int:
        return self._buf.tell()

    def close(self) -> None:
        self._buf.close()


def _transcribe_with_gemini(
    wav_bytes: bytes, language: str
) -> tuple[str, Optional[str], str]:
    settings = get_settings()
    api_key = settings.gemini_api_key.strip()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not set in backend/.env. Add your Gemini API key to transcribe speech.",
        )

    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    prompt = (
        f"Listen to this short audio clip (preferred language hint: {language}). "
        "Respond ONLY with valid JSON containing two keys:\n"
        '1. "transcript": exact spoken words transcribed cleanly (empty string "" if only noise/silence).\n'
        '2. "sound_label": short label if a prominent non-speech sound is heard '
        '(such as "Door knock", "Alarm", "Siren", "Vehicle horn", "Music", "Dog bark"), or "none".\n'
        "Do not wrap the JSON in markdown fences."
    )

    last_exc: Optional[Exception] = None
    for model_name in GEMINI_AUDIO_MODELS:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=[
                    prompt,
                    types.Part.from_bytes(data=wav_bytes, mime_type="audio/wav"),
                ],
            )
            raw = (response.text or "").strip()
            if not raw:
                continue

            # Strip optional markdown code fences if model included them
            if raw.startswith("```"):
                raw = raw.strip("`")
                if raw.startswith("json"):
                    raw = raw[4:].strip()

            try:
                parsed = json.loads(raw)
                transcript = str(parsed.get("transcript", "")).strip()
                sound_label = str(parsed.get("sound_label", "none")).strip()
                if sound_label.lower() in {"", "none", "null", "n/a"}:
                    sound_label = None
                return transcript, sound_label, model_name
            except json.JSONDecodeError:
                return raw, None, model_name
        except Exception as exc:
            last_exc = exc
            logger.warning("Gemini Audio model %s failed: %s", model_name, type(exc).__name__)
            continue

    err_name = type(last_exc).__name__ if last_exc else "EmptyResponse"
    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail=f"Gemini Audio transcription failed ({err_name}). Check GEMINI_API_KEY and quota.",
    )


def transcribe_and_analyze_audio(
    audio_base64: str, mime_type: str, language: str = "en-US"
) -> HearingTranscribeResponse:
    settings = get_settings()
    raw_b64 = audio_base64.strip()
    if raw_b64.startswith("data:") and "," in raw_b64:
        raw_b64 = raw_b64.split(",", 1)[1]

    try:
        audio_bytes = base64.b64decode(raw_b64, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid base64 audio payload.",
        )

    if not audio_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded audio clip is empty.",
        )

    if len(audio_bytes) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"Audio clip exceeds maximum allowed size ({settings.max_upload_mb} MB).",
        )

    wav_bytes = _decode_audio_to_wav_bytes(audio_bytes, mime_type)
    dsp_events, rms_db, peak_db = _analyze_pcm_dsp(wav_bytes)
    engines_used = ["numpy-dsp"]

    # Skip external Gemini call if audio clip is pure silence
    if rms_db < -50.0:
        return HearingTranscribeResponse(
            transcript="",
            language=language,
            sound_events=dsp_events,
            rms_db=rms_db,
            peak_db=peak_db,
            engines_used=engines_used,
        )

    transcript, sound_label, used_model = _transcribe_with_gemini(wav_bytes, language)
    engines_used.append(used_model)

    merged_events = list(dsp_events)
    if sound_label:
        lower = sound_label.lower()
        is_urgent = any(word in lower for word in ("alarm", "siren", "knock", "horn"))
        already_covered = any(lower in ev.label.lower() for ev in merged_events)
        if not already_covered:
            merged_events.insert(
                0,
                SoundEvent(
                    event_id=f"ai_{lower.replace(' ', '_')}",
                    label=sound_label,
                    severity="warning" if is_urgent else "info",
                    confidence=0.82,
                    should_vibrate=is_urgent,
                ),
            )

    if transcript and not any(ev.event_id == "voice_activity" for ev in merged_events):
        merged_events.append(
            SoundEvent(
                event_id="voice_activity",
                label="Someone is Speaking",
                severity="info",
                confidence=0.9,
                should_vibrate=False,
            )
        )

    return HearingTranscribeResponse(
        transcript=transcript,
        language=language,
        sound_events=merged_events,
        rms_db=rms_db,
        peak_db=peak_db,
        engines_used=engines_used,
    )
