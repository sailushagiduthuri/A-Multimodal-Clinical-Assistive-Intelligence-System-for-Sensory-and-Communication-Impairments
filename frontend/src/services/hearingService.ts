import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { getDefaultApiBaseUrl } from '@/services/config';
import { HearingTranscribeResponse } from '@/types/hearing';

interface TranscribeAudioParams {
  uri: string;
  language?: string;
  backendUrl?: string;
  accessToken?: string | null;
}

function inferMimeFromUri(uri: string): string {
  const clean = uri.split('?')[0].toLowerCase();
  if (clean.endsWith('.wav')) return 'audio/wav';
  if (clean.endsWith('.3gp')) return 'audio/3gpp';
  if (clean.endsWith('.aac')) return 'audio/aac';
  if (clean.endsWith('.webm')) return 'audio/webm';
  if (clean.endsWith('.ogg')) return 'audio/ogg';
  if (clean.endsWith('.mp3')) return 'audio/mpeg';
  return 'audio/mp4';
}

export async function audioUriToBase64(
  uri: string
): Promise<{ base64: string; mimeType: string }> {
  if (Platform.OS !== 'web') {
    const file = new File(uri);
    const size = file.size;
    if (size < 256) {
      throw new Error(
        `Microphone recording was too small (${size} bytes). Speak for 2–3 seconds before stopping, and verify microphone permission.`
      );
    }
    const base64 = await file.base64();
    if (!base64 || base64.length < 16) {
      throw new Error('Recorded audio file was empty. Try speaking a bit longer.');
    }
    return { base64, mimeType: inferMimeFromUri(uri) };
  }

  const response = await fetch(uri);
  const blob = await response.blob();
  const detectedMime =
    blob.type && blob.type.startsWith('audio/') ? blob.type : 'audio/webm';

  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Could not encode audio recording.'));
        return;
      }
      resolve(dataUrl.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio clip.'));
    reader.readAsDataURL(blob);
  });

  return { base64, mimeType: detectedMime };
}

export async function transcribeAudioClip({
  uri,
  language = 'en-US',
  backendUrl,
  accessToken,
}: TranscribeAudioParams): Promise<HearingTranscribeResponse> {
  const baseUrl = (backendUrl?.trim() || getDefaultApiBaseUrl()).replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error(
      'Backend URL is not set. Enter your FastAPI URL or set EXPO_PUBLIC_API_URL in frontend/.env.'
    );
  }

  const { base64, mimeType } = await audioUriToBase64(uri);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`${baseUrl}/api/v1/hearing/transcribe`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        audio_base64: base64,
        mime_type: mimeType,
        language,
      }),
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail =
        typeof payload?.detail === 'string'
          ? payload.detail
          : `Backend error (HTTP ${response.status})`;
      throw new Error(detail);
    }

    return payload as HearingTranscribeResponse;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(
        'Audio transcription timed out. Verify FastAPI is running on the same Wi-Fi.'
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
