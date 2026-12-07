import { getDefaultApiBaseUrl } from '@/services/config';
import { audioUriToBase64 } from '@/services/hearingService';
import {
  ISLSignDemo,
  SignRecognizeResponse,
  SignTextToSignResponse,
  SignVoiceToSignResponse,
} from '@/types/sign';

function resolveBaseUrl(backendUrl?: string): string {
  const baseUrl = (backendUrl?.trim() || getDefaultApiBaseUrl()).replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error(
      'Backend URL is not set. Enter your FastAPI URL or set EXPO_PUBLIC_API_URL in frontend/.env.'
    );
  }
  return baseUrl;
}

async function postJson<T>(
  url: string,
  body: Record<string, unknown>,
  accessToken?: string | null
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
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
    return payload as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Request timed out. Verify FastAPI is running on the same Wi-Fi.');
    }
    if (err instanceof Error && /failed to fetch|network request failed/i.test(err.message)) {
      throw new Error(
        `Could not reach ${url}. Verify FastAPI is running and your phone/laptop are on the same network.`
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchIslLibrary(backendUrl?: string): Promise<ISLSignDemo[]> {
  const baseUrl = resolveBaseUrl(backendUrl);
  const response = await fetch(`${baseUrl}/api/v1/sign/library`);
  if (!response.ok) {
    throw new Error(`Could not load ISL library (HTTP ${response.status})`);
  }
  return (await response.json()) as ISLSignDemo[];
}

export async function translateTextToIsl(
  text: string,
  backendUrl?: string,
  accessToken?: string | null
): Promise<SignTextToSignResponse> {
  const baseUrl = resolveBaseUrl(backendUrl);
  return postJson<SignTextToSignResponse>(
    `${baseUrl}/api/v1/sign/text-to-sign`,
    { text },
    accessToken
  );
}

export async function translateVoiceToIsl(
  uri: string,
  language = 'en-US',
  backendUrl?: string,
  accessToken?: string | null
): Promise<SignVoiceToSignResponse> {
  const baseUrl = resolveBaseUrl(backendUrl);
  const { base64, mimeType } = await audioUriToBase64(uri);
  return postJson<SignVoiceToSignResponse>(
    `${baseUrl}/api/v1/sign/voice-to-sign`,
    { audio_base64: base64, mime_type: mimeType, language },
    accessToken
  );
}

export async function recognizeSignFromImage(
  imageBase64: string,
  mimeType = 'image/jpeg',
  backendUrl?: string,
  accessToken?: string | null
): Promise<SignRecognizeResponse> {
  const baseUrl = resolveBaseUrl(backendUrl);
  return postJson<SignRecognizeResponse>(
    `${baseUrl}/api/v1/sign/recognize`,
    { image_base64: imageBase64, mime_type: mimeType },
    accessToken
  );
}
