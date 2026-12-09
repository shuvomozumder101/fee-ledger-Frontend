const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';
const memCache = new Map();

export async function api(path, { method = 'GET', body, headers = {}, fresh = false } = {}) {
  if (method === 'GET' && !fresh && memCache.has(path)) {    
    fetchFresh(path, headers).catch(() => {});
    return memCache.get(path);
  }
  if (method !== 'GET') memCache.clear();
  return fetchFresh(path, headers, method, body);
}

async function fetchFresh(path, headers = {}, method = 'GET', body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('server setup error, please check your internet connection and try again later।');
  }
  let data = null;
  try { data = await res.json(); } catch {  }
  if (!res.ok) {
    const err = new Error(data?.error || `something went wrong (code ${res.status})।`);
    err.status = res.status;
    throw err;
  }
  if (method === 'GET') memCache.set(path, data);
  return data;
}