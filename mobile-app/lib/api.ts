import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";

const API_URL = (process.env.EXPO_PUBLIC_API_URL || Constants.expoConfig?.extra?.apiBaseUrl || "http://10.0.2.2:8000").replace(/\/$/, "");
const TOKEN_KEY = "aiptm_access_token";
export class ApiError extends Error { constructor(message: string, public status: number) { super(message); this.name = "ApiError"; } }

export async function saveToken(token: string) { await SecureStore.setItemAsync(TOKEN_KEY, token); }
export async function getToken() { return SecureStore.getItemAsync(TOKEN_KEY); }
export async function clearToken() { await SecureStore.deleteItemAsync(TOKEN_KEY); }

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  let response: Response;
  try { response = await fetch(`${API_URL}/api/v1${path}`, { ...options, headers }); }
  catch { throw new ApiError(`Cannot reach API at ${API_URL}. Check the backend and device network address.`, 0); }
  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) await clearToken();
    const message = payload && typeof payload === "object" && "detail" in payload ? String(payload.detail) : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }
  return payload as T;
}

export async function login(email: string, password: string) {
  const body = new URLSearchParams({ username: email, password });
  const response = await fetch(`${API_URL}/api/v1/auth/login`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(payload?.detail || "Unable to sign in.", response.status);
  await saveToken(payload.access_token);
  return api<Record<string, unknown>>("/users/me");
}

export async function register(full_name: string, email: string, password: string) {
  await api("/auth/register", { method: "POST", body: JSON.stringify({ full_name, email, password }) });
  return login(email, password);
}

export const apiBaseUrl = API_URL;
