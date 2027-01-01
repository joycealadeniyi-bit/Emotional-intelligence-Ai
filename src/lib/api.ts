import supabase from './supabase';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function buildHeaders(withJson: boolean) {
  const headers: Record<string, string> = {};
  if (withJson) headers['Content-Type'] = 'application/json';
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) headers.Authorization = `Bearer ${token}`;
  } catch {
    /* unauthenticated */
  }
  return headers;
}

async function handle<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const message =
      (data as { error?: string } | null)?.error || `Request failed with status ${res.status}.`;
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { headers: await buildHeaders(false) });
  return handle<T>(res);
}

export async function apiSend<T>(path: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: await buildHeaders(true),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return handle<T>(res);
}

export function query(params: Record<string, string | number | undefined | null>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}

/**
 * Public reference data embedded in the single-file build. Used only when the
 * hosted API cannot be reached (for example when the file is opened offline).
 */
export function apiFallback<T>(key: string): T | null {
  const store = (window as unknown as { __RT_FALLBACK__?: Record<string, unknown> }).__RT_FALLBACK__;
  if (!store) return null;
  return (store[key] as T) ?? null;
}
