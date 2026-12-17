// In-memory admin session token store (never written to localStorage/sessionStorage)
let adminBearerToken: string | null = null;

export function setAdminToken(token: string | null) {
  adminBearerToken = token;
}

export function getAdminToken(): string | null {
  return adminBearerToken;
}

export async function adminFetch<T = any>(
  url: string,
  options: RequestInit & { googleToken?: string | null } = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'TriveniAdmin');

  if (adminBearerToken) {
    headers.set('Authorization', `Bearer ${adminBearerToken}`);
  }
  if (options.googleToken) {
    headers.set('X-Google-Access-Token', options.googleToken);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}
