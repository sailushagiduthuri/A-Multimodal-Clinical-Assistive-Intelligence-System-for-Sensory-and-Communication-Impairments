import { getDefaultApiBaseUrl } from '@/services/config';

export interface BackendHealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
}

/**
 * Checks whether the FastAPI backend is reachable at EXPO_PUBLIC_API_URL.
 * Uses a short timeout so the UI never hangs when testing offline.
 */
export async function checkBackendHealth(customUrl?: string): Promise<BackendHealthResponse> {
  const baseUrl = (customUrl ?? getDefaultApiBaseUrl()).trim().replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error(
      'EXPO_PUBLIC_API_URL is not configured yet. Set it in frontend/.env or test localhost.'
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const response = await fetch(`${baseUrl}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Backend responded with HTTP ${response.status}`);
    }
    return (await response.json()) as BackendHealthResponse;
  } finally {
    clearTimeout(timer);
  }
}
