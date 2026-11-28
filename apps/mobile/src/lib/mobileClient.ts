import * as SecureStore from 'expo-secure-store';

const SESSION_TOKEN_KEY = 'bashabari_session_token';
const API_BASE_URL_KEY = 'bashabari_api_base_url';

export interface MobileApiError {
  status: number;
  code: string;
  message: string;
  setupRequired?: boolean;
}

export function getDefaultApiBaseUrl(): string {
  return (process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:4000').replace(/\/$/, '');
}

export async function getConfiguredApiBaseUrl(): Promise<string> {
  const override = await SecureStore.getItemAsync(API_BASE_URL_KEY);
  return (override || getDefaultApiBaseUrl()).replace(/\/$/, '');
}

export async function setConfiguredApiBaseUrl(url: string): Promise<void> {
  const trimmed = url.trim().replace(/\/$/, '');
  if (!trimmed) {
    await SecureStore.deleteItemAsync(API_BASE_URL_KEY);
  } else {
    await SecureStore.setItemAsync(API_BASE_URL_KEY, trimmed);
  }
}

export async function getStoredSessionToken(): Promise<string | null> {
  return SecureStore.getItemAsync(SESSION_TOKEN_KEY);
}

export async function setStoredSessionToken(token: string | null): Promise<void> {
  if (!token) {
    await SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
  } else {
    await SecureStore.setItemAsync(SESSION_TOKEN_KEY, token);
  }
}

async function mobileRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = await getConfiguredApiBaseUrl();
  const token = await getStoredSessionToken();

  const headers: Record<string, string> = {
    'X-Client-Platform': 'mobile',
    'X-Requested-With': 'BashabariMobile',
  };
  if (init.body) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}/api/v1${path}`, {
    ...init,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const err: MobileApiError = {
      status: res.status,
      code: String(data.error || 'API_ERROR'),
      message: String(data.message || `Request failed (${res.status})`),
      setupRequired: Boolean(data.setupRequired),
    };
    throw err;
  }

  return data as T;
}

export const mobileApi = {
  get: <T>(path: string) => mobileRequest<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) =>
    mobileRequest<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    mobileRequest<T>(path, { method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined }),
};

export function formatBdtMobile(paisa: number): string {
  const bdt = Number((paisa / 100).toFixed(2));
  return `BDT ${bdt.toLocaleString('en-BD', {
    minimumFractionDigits: bdt % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
