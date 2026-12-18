// Seluruh komunikasi frontend dengan backend lewat Fetch API. Frontend tidak menyentuh basis data.
const KEY = 'tracer_session';

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors || null;
  }
}

export const session = {
  get() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } },
  set(value) { sessionStorage.setItem(KEY, JSON.stringify(value)); },
  clear() { sessionStorage.removeItem(KEY); },
};

async function request(method, path, body) {
  const headers = {};
  const s = session.get();
  if (s && s.token) headers.Authorization = `Bearer ${s.token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'Tidak dapat terhubung ke server. Periksa apakah backend sudah berjalan.');
  }
  if (res.status === 204) return null;
  let json = null;
  try { json = await res.json(); } catch { /* respons bukan JSON */ }
  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') {
      session.clear();
      location.hash = '#/login';
    }
    throw new ApiError(res.status, (json && json.message) || 'Terjadi kesalahan', json && json.errors);
  }
  return json.data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  del: (path) => request('DELETE', path),
};

export const qs = (params) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.set(k, v); });
  const s = p.toString();
  return s ? `?${s}` : '';
};
