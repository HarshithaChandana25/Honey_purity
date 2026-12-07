import type { RiskCategory, Sample, ScreeningResult } from '@/types/sample';

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

/**
 * True when a real backend URL has been configured. When false, the app runs
 * in clearly-labelled demo mode: no network calls are made and all data is
 * simulated locally. Demo data is never mixed with real backend responses.
 */
export const isBackendConfigured = () => API_BASE_URL.length > 0;

// ---------------------------------------------------------------------------
// Result envelope used by every API call
// ---------------------------------------------------------------------------

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  /** Field-level validation errors from the backend (422 / 400). */
  fieldErrors?: Record<string, string>;
  /** Human-readable message for banners/toasts. */
  error?: string;
  status?: number;
  /** True when the call was served by local demo data instead of the backend. */
  demo: boolean;
}

export function errResult(error: string, status?: number, fieldErrors?: Record<string, string>): { ok: false; error: string; status?: number; fieldErrors?: Record<string, string>; demo: false } {
  return { ok: false, error, status, fieldErrors, demo: false };
}

// ---------------------------------------------------------------------------
// Token storage (access + refresh JWT)
// ---------------------------------------------------------------------------

const ACCESS_KEY = 'honeylens_access_token';
const REFRESH_KEY = 'honeylens_refresh_token';

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function setTokens(access: string, refresh?: string | null) {
  localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

// ---------------------------------------------------------------------------
// Core request helper
// ---------------------------------------------------------------------------

type bodyInit = Record<string, unknown> | FormData | undefined;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: bodyInit;
  /** Skip attaching the Authorization header (login/register/refresh). */
  skipAuth?: boolean;
  signal?: AbortSignal;
}

let onUnauthorized: (() => void) | null = null;
/** Registered by AuthContext so a failed refresh redirects to login. */
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

/** Try one refresh-token round trip; returns a new access token or null. */
async function tryRefresh(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const access = json?.access_token ?? json?.accessToken;
    if (typeof access !== 'string') return null;
    setTokens(access, json?.refresh_token ?? refresh);
    return access;
  } catch {
    return null;
  }
}

function buildHeaders(opts: RequestOptions, isFormData: boolean): Record<string, string> {
  const headers: Record<string, string> = {};
  if (!isFormData) headers['Content-Type'] = 'application/json';
  if (!opts.skipAuth) {
    const token = getAccessToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

function extractFieldErrors(json: unknown): Record<string, string> | undefined {
  if (!json || typeof json !== 'object') return undefined;
  const obj = json as Record<string, unknown>;
  // FastAPI 422 shape: { detail: [{ loc: [...], msg }] } — flatten to field map
  if (Array.isArray(obj.detail)) {
    const fieldErrors: Record<string, string> = {};
    for (const item of obj.detail) {
      if (item && typeof item === 'object' && 'loc' in item && 'msg' in item) {
        const key = (item.loc as unknown[]).filter((l) => l !== 'body').pop();
        if (typeof key === 'string') fieldErrors[key] = String(item.msg);
      }
    }
    return Object.keys(fieldErrors).length ? fieldErrors : undefined;
  }
  // Simple shape: { field: "message" } or { errors: { field: msg } }
  if (obj.errors && typeof obj.errors === 'object' && !Array.isArray(obj.errors)) {
    return obj.errors as Record<string, string>;
  }
  const flat: Record<string, string> = {};
  let hasAny = false;
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string' && k !== 'detail' && k !== 'message') {
      flat[k] = v;
      hasAny = true;
    }
  }
  return hasAny ? flat : undefined;
}

export async function request<T>(
  path: string,
  opts: RequestOptions = {},
  retryOn401 = true,
): Promise<ApiResult<T>> {
  if (!isBackendConfigured()) {
    return { ok: false, error: 'Backend not configured — demo mode active', status: 0, demo: true };
  }
  const isFormData = opts.body instanceof FormData;
  const doFetch = async (token?: string): Promise<Response> => {
    const headers = buildHeaders(opts, isFormData);
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return fetch(`${API_BASE_URL}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: isFormData ? (opts.body as FormData) : opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  };

  let res: Response;
  try {
    res = await doFetch();
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      return { ok: false, error: 'Request cancelled', status: 0, demo: false };
    }
    return errResult('Cannot reach the server. Please check your connection or try again later.', 0);
  }

  // Access token expired — refresh once and retry the original request.
  if (res.status === 401 && retryOn401 && !opts.skipAuth) {
    const newToken = await tryRefresh();
    if (newToken) {
      res = await doFetch(newToken);
      if (res.status !== 401) return parseResponse<T>(res);
    }
    onUnauthorized?.();
    return errResult('Your session has expired. Please sign in again.', 401);
  }

  return parseResponse<T>(res);
}

async function parseResponse<T>(res: Response): Promise<ApiResult<T>> {
  let json: unknown = null;
  try {
    const text = await res.text();
    json = text ? JSON.parse(text) : null;
  } catch {
    // non-JSON body
  }

  if (!res.ok) {
    const obj = json as Record<string, unknown> | null;
    const message =
      (typeof obj?.detail === 'string' && obj.detail) ||
      (typeof obj?.message === 'string' && obj.message) ||
      defaultMessage(res.status);
    return errResult(message, res.status, extractFieldErrors(json));
  }

  return { ok: true, data: json as T, status: res.status, demo: false };
}

function defaultMessage(status: number): string {
  switch (status) {
    case 400: return 'The request was invalid. Please check your input.';
    case 401: return 'Please sign in to continue.';
    case 403: return 'You do not have permission to perform this action.';
    case 404: return 'The requested item could not be found.';
    case 409: return 'This record already exists.';
    case 413: return 'The uploaded file is too large.';
    case 422: return 'Some fields need attention. Please review your input.';
    case 429: return 'Too many requests. Please wait a moment and try again.';
    case 500: return 'The server encountered an error. Please try again later.';
    default: return `Request failed (error ${status}).`;
  }
}

// ---------------------------------------------------------------------------
// Shared response types (adjust once the backend developer confirms schemas)
// ---------------------------------------------------------------------------

export interface AuthUser {
  id: string | number;
  name: string;
  email: string;
  user_type: string;
}

export interface AuthPayload {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
  user: AuthUser;
}

export interface SampleDto {
  id: string | number;
  batch_id?: string;
  sample_name: string;
  producer_name?: string;
  producer_contact?: string;
  floral_origin?: string;
  region?: string;
  district?: string;
  state?: string;
  harvest_date?: string;
  storage_conditions?: string;
  storage_duration?: string;
  ambient_temperature?: string | number | null;
  description?: string;
  notes?: string;
  registered_at?: string;
  created_at?: string;
  image_url?: string | null;
  screening_status?: string;
  risk_category?: RiskCategory | null;
  [key: string]: unknown;
}

export interface ScreeningDto {
  id?: string | number;
  sample_id?: string | number;
  analyzed_at?: string;
  risk_category?: RiskCategory;
  confidence?: number;
  features?: { label: string; value: string; note?: string }[];
  summary?: string;
  unusual_patterns?: string[];
  recommended_next_steps?: string[];
  [key: string]: unknown;
}

export interface PassportDto {
  batch_id?: string;
  producer_name?: string;
  producer_contact?: string;
  floral_origin?: string;
  region?: string;
  district?: string;
  state?: string;
  harvest_date?: string;
  storage_conditions?: string;
  storage_duration?: string;
  screening_history?: { date: string; risk_category: RiskCategory; confidence: number }[];
  lab_verification_status?: 'verified' | 'not_verified' | string;
  lab_reports?: { title: string; date: string }[];
  qr_code_url?: string | null;
  [key: string]: unknown;
}

export interface DashboardStatsDto {
  total_samples?: number;
  screened?: number;
  low_risk?: number;
  requiring_verification?: number;
  [key: string]: unknown;
}

// Keep existing public surface used elsewhere in the app
export type { Sample, ScreeningResult };
