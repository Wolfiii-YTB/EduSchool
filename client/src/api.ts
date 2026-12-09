// En local, le proxy Vite renvoie vers l'API Express.
// En production (ex. GitHub Pages), définir VITE_API_URL vers l'API hébergée.
const API_ORIGIN = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';
const BASE = `${API_ORIGIN}/api`;
const TOKEN_KEY = 'eduschool_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(BASE + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') clearToken();
    throw new Error((data as any).error || 'Une erreur est survenue');
  }
  return data as T;
}

export const api = {
  get: <T = any>(path: string) => request<T>(path),
  post: <T = any>(path: string, body?: any) => request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T = any>(path: string, body?: any) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  put: <T = any>(path: string, body?: any) => request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  del: <T = any>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export const fmtDate = (d?: string, opts?: Intl.DateTimeFormatOptions) => {
  if (!d) return '—';
  const date = new Date(d.length === 10 ? `${d}T12:00:00` : d.replace(' ', 'T'));
  if (isNaN(date.getTime())) return d;
  return new Intl.DateTimeFormat('fr-FR', opts || { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
};
export const fmtShort = (d?: string) => fmtDate(d, { day: '2-digit', month: 'short' });
