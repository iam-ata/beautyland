const TOKEN_STORAGE_KEY = 'beautyland_api_token';
const GUEST_STORAGE_KEY = 'beautyland_guest_token';

function readEnv(key: string): string | undefined {
  const metaEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
  return metaEnv?.[key];
}

export function isApiEnabled(): boolean {
  return typeof window !== 'undefined' && readEnv('VITE_API_ENABLED') !== 'false';
}

function usesCookieAuth(): boolean {
  return readEnv('VITE_AUTH_TOPOLOGY') !== 'api_bearer';
}

export function getApiBaseUrl(): string {
  const configured = readEnv('VITE_API_BASE_URL');
  if (configured && configured.trim().length > 0) {
    return configured.replace(/\/+$/, '');
  }
  return '/api/v1';
}

export function getBackendOrigin(): string {
  const base = getApiBaseUrl();
  if (/^https?:\/\//i.test(base)) {
    return base.replace(/\/api\/v1$/i, '');
  }
  return '';
}

export function resolveApiAssetUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('/storage/')) {
    const origin = getBackendOrigin();
    return origin ? `${origin}${pathOrUrl}` : pathOrUrl;
  }
  return pathOrUrl;
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function getOrCreateGuestToken(): string {
  if (typeof window === 'undefined') return 'ssr-guest';
  try {
    const existing = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (existing && existing.length >= 12) return existing;
    const next =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `guest-${crypto.randomUUID()}`
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(GUEST_STORAGE_KEY, next);
    return next;
  } catch {
    return `guest-mem-${Date.now()}`;
  }
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export interface ApiProblemPayload {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  message?: string;
  instance?: string;
  request_id?: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;
  readonly errors: Record<string, string[]>;
  readonly requestId?: string;

  constructor(status: number, problem: ApiProblemPayload) {
    const firstFieldMsg = problem.errors
      ? Object.values(problem.errors).flat().find((s) => typeof s === 'string' && s.trim().length > 0)
      : undefined;
    const message =
      firstFieldMsg ||
      problem.detail ||
      problem.message ||
      problem.title ||
      `خطای ارتباط با سرور (${status})`;
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = message;
    this.errors = problem.errors ?? {};
    this.requestId = problem.request_id;
  }

  getFieldError(field: string): string | undefined {
    return this.errors[field]?.[0];
  }
}

export interface RequestOptions {
  cache?: RequestCache;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  idempotencyKey?: string;
  headers?: Record<string, string>;
  withGuestToken?: boolean;
  signal?: AbortSignal;
}

export async function ensureCsrfCookie(): Promise<void> {
  if (!isApiEnabled() || !usesCookieAuth()) return;
  try {
    await fetch(`${getBackendOrigin()}/sanctum/csrf-cookie`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
  } catch {
    // Fallback gracefully to Bearer token when cross-origin cookie is skipped
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const url = path.startsWith('http')
    ? path
    : `${getApiBaseUrl()}/${path.replace(/^\/+/, '')}`;

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    Accept: 'application/json, application/problem+json',
    ...(options.headers ?? {}),
  };

  if (!isFormData && options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (options.withGuestToken !== false) {
    headers['X-Guest-Token'] = getOrCreateGuestToken();
  }

  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }

  const xsrf = usesCookieAuth() ? getCookie('XSRF-TOKEN') : null;
  if (xsrf) {
    headers['X-XSRF-TOKEN'] = xsrf;
  }

  const spaKey = readEnv('VITE_SPA_CLIENT_KEY');
  if (spaKey) {
    headers['X-Client-Key'] = spaKey;
  }

  const response = await fetch(url, {
    method: options.method ?? 'GET',
    credentials: usesCookieAuth() ? 'include' : 'omit',
    cache: options.cache,
    headers,
    signal: options.signal,
    body:
      options.body === undefined
        ? undefined
        : isFormData
          ? (options.body as FormData)
          : JSON.stringify(options.body),
  });

  if (response.status === 204 || response.status === 304) {
    return undefined as T;
  }

  let parsed: unknown = null;
  const text = await response.text();
  if (text.length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { detail: text };
    }
  }

  if (!response.ok) {
    const problem: ApiProblemPayload =
      typeof parsed === 'object' && parsed !== null ? (parsed as ApiProblemPayload) : {};
    throw new ApiError(response.status, problem);
  }

  if (typeof parsed === 'object' && parsed !== null && 'data' in parsed) {
    return (parsed as { data: T }).data;
  }

  return parsed as T;
}

export async function apiRequestFull<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const url = path.startsWith('http')
    ? path
    : `${getApiBaseUrl()}/${path.replace(/^\/+/, '')}`;

  const headers: Record<string, string> = {
    Accept: 'application/json, application/problem+json',
    ...(options.headers ?? {}),
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getStoredToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.withGuestToken !== false) headers['X-Guest-Token'] = getOrCreateGuestToken();
  const xsrf = usesCookieAuth() ? getCookie('XSRF-TOKEN') : null;
  if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;

  const response = await fetch(url, {
    method: options.method ?? 'GET',
    credentials: usesCookieAuth() ? 'include' : 'omit',
    headers,
    signal: options.signal,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const text = await response.text();
  const parsed = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new ApiError(response.status, parsed as ApiProblemPayload);
  }
  return parsed as T;
}

export function createIdempotencyKey(prefix = 'bl'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
