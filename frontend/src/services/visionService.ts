import { getDefaultApiBaseUrl } from '@/services/config';
import { VisionAnalysisResponse, VisionMode } from '@/types/vision';

interface AnalyzeImageParams {
  uri: string;
  base64?: string | null;
  mimeType?: string;
  mode: VisionMode;
  backendUrl?: string;
  accessToken?: string | null;
}

async function uriToBase64(uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Could not encode image data.'));
        return;
      }
      resolve(dataUrl.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read image file for upload.'));
    reader.readAsDataURL(blob);
  });
}

export async function analyzeVisionImage({
  uri,
  base64,
  mimeType = 'image/jpeg',
  mode,
  backendUrl,
  accessToken,
}: AnalyzeImageParams): Promise<VisionAnalysisResponse> {
  const baseUrl = (backendUrl?.trim() || getDefaultApiBaseUrl()).replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error(
      'Backend URL is not set. Enter your FastAPI URL (e.g., http://192.168.x.x:8000) or set EXPO_PUBLIC_API_URL in frontend/.env.'
    );
  }

  const imageBase64 = base64 && base64.length > 0 ? base64 : await uriToBase64(uri);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`${baseUrl}/api/v1/vision/analyze-base64`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        image_base64: imageBase64,
        mime_type: mimeType,
        mode,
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

    return payload as VisionAnalysisResponse;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(
        'Vision analysis timed out. Make sure FastAPI is running and reachable on the same Wi-Fi.'
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
