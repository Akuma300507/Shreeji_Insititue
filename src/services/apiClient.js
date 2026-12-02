const RAW_API_BASE = (import.meta.env?.VITE_API_URL || "/api").replace(/\/+$/, "");
const TOKEN_KEY = "shreeji_auth_token";

export function getApiBase() {
  return RAW_API_BASE;
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAuthToken() {
  setAuthToken("");
}

export async function apiRequest(path, { method = "GET", body, headers = {} } = {}) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${RAW_API_BASE}${cleanPath}`;
  const token = getAuthToken();

  const finalHeaders = {
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  const res = await fetch(url, {
    method,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await res.json().catch(() => null);
  } else {
    const text = await res.text().catch(() => "");
    data = text ? { message: text } : null;
  }

  if (!res.ok) {
    const errMsg = data?.error || data?.message || `Request failed (${res.status})`;
    const error = new Error(errMsg);
    error.status = res.status;
    throw error;
  }

  return data;
}

export const apiGet = (path) => apiRequest(path, { method: "GET" });
export const apiPost = (path, body) => apiRequest(path, { method: "POST", body });
export const apiPut = (path, body) => apiRequest(path, { method: "PUT", body });
export const apiDelete = (path) => apiRequest(path, { method: "DELETE" });
