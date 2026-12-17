const ENV_API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

export const BACKEND_URL_KEY = "chronosphere-api-base-url";
export const ACCESS_TOKEN_KEY = "chronosphere-access-token";
export const CURRENT_USER_KEY = "chronosphere-current-user";
export const PROFILE_KEY = "chronosphere-profile";
export const ONBOARDING_KEY = "chronosphere-onboarding-complete";

export function isCapacitorNative(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as Window & {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
  };
  if (win.Capacitor?.isNativePlatform?.()) return true;
  if (window.location.protocol === "capacitor:") return true;
  if (
    /Android/i.test(window.navigator.userAgent) &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") &&
    window.location.port === ""
  ) {
    return true;
  }
  return false;
}

export function normalizeApiBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return trimmed.replace(/\/api\/v1$/i, "");
}

export function getDefaultApiBaseUrl(): string {
  const isLocalEnv =
    !ENV_API_URL ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(ENV_API_URL);
  if (ENV_API_URL && !isLocalEnv) {
    return normalizeApiBaseUrl(ENV_API_URL);
  }
  if (isCapacitorNative()) {
    return "http://10.0.2.2:8000";
  }
  return normalizeApiBaseUrl(ENV_API_URL || "http://localhost:8000");
}

export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem(BACKEND_URL_KEY);
    if (saved) {
      const normalized = normalizeApiBaseUrl(saved);
      if (normalized) return normalized;
    }
  }
  return getDefaultApiBaseUrl();
}

export function setApiBaseUrl(url: string): string {
  const normalized = normalizeApiBaseUrl(url);
  if (!normalized || !/^https?:\/\/.+/i.test(normalized)) {
    throw new Error("Please enter a valid http:// or https:// backend URL.");
  }
  if (typeof window !== "undefined") {
    localStorage.setItem(BACKEND_URL_KEY, normalized);
  }
  return normalized;
}

export function resetApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    localStorage.removeItem(BACKEND_URL_KEY);
  }
  return getDefaultApiBaseUrl();
}

export async function testBackendConnection(
  candidateUrl?: string
): Promise<{ ok: boolean; url: string; message: string }> {
  const baseUrl = candidateUrl
    ? normalizeApiBaseUrl(candidateUrl)
    : getApiBaseUrl();
  if (!baseUrl || !/^https?:\/\/.+/i.test(baseUrl)) {
    return {
      ok: false,
      url: baseUrl,
      message: "Enter a valid http:// or https:// backend URL.",
    };
  }
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(`${baseUrl}/health`, {
      cache: "no-store",
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        ok: false,
        url: baseUrl,
        message: `Backend responded with status ${response.status}.`,
      };
    }
    return {
      ok: true,
      url: baseUrl,
      message:
        data && typeof data === "object" && "status" in data
          ? `Connected (${String((data as { status: unknown }).status)})`
          : "Connected to backend.",
    };
  } catch (err) {
    return {
      ok: false,
      url: baseUrl,
      message:
        err instanceof Error && err.name === "AbortError"
          ? `Connection timed out reaching ${baseUrl}.`
          : `Could not reach ${baseUrl}. Verify server address, firewall, and network.`,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

const API_BASE = getDefaultApiBaseUrl();

export type BackendUser = {
  id: string;
  email: string;
  full_name?: string | null;
  is_active: boolean;
  is_superuser: boolean;
  age?: number | null;
  education_level?: string | null;
  goal?: string | null;
  cgpa?: number | null;
  study_hours_per_day?: number | null;
  coding_hours_per_day?: number | null;
  exercise_hours_per_day?: number | null;
  sleep_hours?: number | null;
  attendance_percent?: number | null;
  certifications?: number | null;
  projects_completed?: number | null;
  leetcode_problems?: number | null;
  github_commits_month?: number | null;
  internships?: number | null;
  income_monthly?: number | null;
  monthly_expense?: number | null;
  savings?: number | null;
  mood?: string | null;
  profile_data?: Record<string, unknown> | null;
  onboarding_complete?: boolean;
};

export function getAccessToken(): string | null {
  return typeof window === "undefined"
    ? null
    : localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
  }
}

export function clearAuthStorage(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(CURRENT_USER_KEY);
  localStorage.removeItem(PROFILE_KEY);
  localStorage.removeItem(ONBOARDING_KEY);
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const baseUrl = getApiBaseUrl();
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/v1${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new Error(
      `Cannot reach backend at ${baseUrl}. Check your network connection or update Backend Server URL in Settings.`
    );
  }

  const payload =
    response.status === 204
      ? null
      : await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
    }
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? String((payload as { detail: unknown }).detail)
        : `Request failed (${response.status})`;
    throw new Error(detail);
  }

  return payload as T;
}

export async function loginWithPassword(
  email: string,
  password: string
): Promise<{ access_token: string; token_type: string }> {
  const baseUrl = getApiBaseUrl();
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ username: email.trim(), password }),
      cache: "no-store",
    });
  } catch {
    throw new Error(
      `Cannot reach backend at ${baseUrl}. Check your network connection or update Backend Server URL.`
    );
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      result && typeof result === "object" && "detail" in result
        ? String((result as { detail: unknown }).detail)
        : "Invalid email or password.";
    throw new Error(detail);
  }
  return result as { access_token: string; token_type: string };
}

export function normalizeProfileFromUser(
  user: BackendUser
): Record<string, unknown> | null {
  const raw =
    user.profile_data && typeof user.profile_data === "object"
      ? { ...user.profile_data }
      : null;

  if (!raw && !user.onboarding_complete) {
    return null;
  }

  const base: Record<string, unknown> = raw ? { ...raw } : {};
  const fullName =
    (typeof base.fullName === "string" && base.fullName.trim()) ||
    (typeof base.name === "string" && base.name.trim()) ||
    user.full_name ||
    user.email;

  const goalsList = Array.isArray(base.goal)
    ? base.goal
    : Array.isArray(base.goals)
    ? base.goals
    : user.goal
    ? user.goal
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

  return {
    ...base,
    userId: user.id,
    email: user.email,
    fullName,
    name: fullName,
    goal: goalsList,
    goals: goalsList,
    age: base.age ?? (user.age != null ? String(user.age) : ""),
    educationLevel: base.educationLevel ?? user.education_level ?? "",
    dailyHours:
      base.dailyHours ??
      base.dailyStudyTime ??
      (user.study_hours_per_day != null ? String(user.study_hours_per_day) : ""),
    dailyStudyTime:
      base.dailyStudyTime ??
      base.dailyHours ??
      (user.study_hours_per_day != null ? String(user.study_hours_per_day) : ""),
  };
}

export async function syncSessionAndProfile(): Promise<{
  user: BackendUser;
  profile: Record<string, unknown> | null;
  onboardingComplete: boolean;
}> {
  const user = await apiRequest<BackendUser>("/users/me");

  if (typeof window !== "undefined") {
    localStorage.setItem(
      CURRENT_USER_KEY,
      JSON.stringify({
        id: user.id,
        email: user.email,
        name: user.full_name || user.email,
      })
    );
  }

  const profile = normalizeProfileFromUser(user);
  const onboardingComplete = Boolean(user.onboarding_complete && profile);

  if (typeof window !== "undefined") {
    if (onboardingComplete && profile) {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      localStorage.setItem(ONBOARDING_KEY, "true");
    } else {
      localStorage.removeItem(ONBOARDING_KEY);
    }
  }

  return { user, profile, onboardingComplete };
}

export async function saveUserProfileToBackend(
  profileData: Record<string, unknown>,
  onboardingComplete = true
): Promise<BackendUser> {
  const fullName =
    (typeof profileData.fullName === "string" && profileData.fullName.trim()) ||
    (typeof profileData.name === "string" && profileData.name.trim()) ||
    undefined;

  const ageNum =
    profileData.age !== undefined && profileData.age !== ""
      ? Number(profileData.age)
      : undefined;

  const dailyStr =
    typeof profileData.dailyHours === "string"
      ? profileData.dailyHours
      : typeof profileData.dailyStudyTime === "string"
      ? profileData.dailyStudyTime
      : "";
  const studyHours = dailyStr ? Number.parseFloat(dailyStr) : undefined;

  const goalArr = Array.isArray(profileData.goal)
    ? profileData.goal
    : Array.isArray(profileData.goals)
    ? profileData.goals
    : [];
  const goalStr = goalArr.map(String).filter(Boolean).join(", ") || undefined;

  const educationLevel =
    (typeof profileData.educationLevel === "string" &&
      profileData.educationLevel) ||
    (typeof profileData.course === "string" && profileData.course) ||
    (typeof profileData.stream === "string" && profileData.stream) ||
    undefined;

  const body: Record<string, unknown> = {
    full_name: fullName,
    profile_data: profileData,
    onboarding_complete: onboardingComplete,
  };

  if (ageNum !== undefined && Number.isFinite(ageNum) && ageNum >= 13 && ageNum <= 120) {
    body.age = Math.round(ageNum);
  }
  if (educationLevel) {
    body.education_level = educationLevel.slice(0, 40);
  }
  if (goalStr) {
    body.goal = goalStr.slice(0, 300);
  }
  if (studyHours !== undefined && Number.isFinite(studyHours) && studyHours >= 0 && studyHours <= 24) {
    body.study_hours_per_day = studyHours;
  }

  const updated = await apiRequest<BackendUser>("/users/me", {
    method: "PUT",
    body: JSON.stringify(body),
  });

  if (typeof window !== "undefined") {
    const normalized = normalizeProfileFromUser(updated) || profileData;
    localStorage.setItem(PROFILE_KEY, JSON.stringify(normalized));
    localStorage.setItem(ONBOARDING_KEY, onboardingComplete ? "true" : "false");
    localStorage.setItem(
      CURRENT_USER_KEY,
      JSON.stringify({
        id: updated.id,
        email: updated.email,
        name: updated.full_name || updated.email,
      })
    );
  }

  return updated;
}

export async function loadWorkspaceItems<T>(
  collection: string,
  fallbackLocalKey?: string
): Promise<T[]> {
  const response = await apiRequest<{ collection: string; items: T[] }>(
    `/workspace/${collection}`
  );

  if (
    response.items.length === 0 &&
    fallbackLocalKey &&
    typeof window !== "undefined"
  ) {
    const raw = localStorage.getItem(fallbackLocalKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          await saveWorkspaceItems(collection, parsed, fallbackLocalKey);
          return parsed as T[];
        }
      } catch {
        // Ignore malformed legacy localStorage data
      }
    }
  }

  if (fallbackLocalKey && typeof window !== "undefined") {
    localStorage.setItem(fallbackLocalKey, JSON.stringify(response.items));
  }

  return response.items;
}

export async function saveWorkspaceItems<T>(
  collection: string,
  items: T[],
  localKey?: string
): Promise<void> {
  if (localKey && typeof window !== "undefined") {
    localStorage.setItem(localKey, JSON.stringify(items));
  }
  await apiRequest(`/workspace/${collection}`, {
    method: "PUT",
    body: JSON.stringify({ items }),
  });
}

export type AIChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type AIChatResponse = {
  content: string;
  provider: string;
  model: string;
  sources: Array<{
    source_id: string;
    memory_id: string;
    chunk_index: number;
    similarity: number;
    content: string;
  }>;
};

export async function aiChat(options: {
  messages: AIChatMessage[];
  temperature?: number;
  jsonMode?: boolean;
  useRag?: boolean;
  feature?: string;
}): Promise<AIChatResponse> {
  return apiRequest<AIChatResponse>("/ai/chat", {
    method: "POST",
    body: JSON.stringify({
      messages: options.messages,
      temperature: options.temperature ?? 0.7,
      json_mode: options.jsonMode ?? false,
      use_rag: options.useRag ?? false,
      feature: options.feature,
    }),
  });
}

export async function ingestDocumentText(
  content: string,
  memoryType = "document",
  metadata?: Record<string, unknown>
): Promise<{ id: string; chunk_count: number }> {
  return apiRequest<{ id: string; chunk_count: number }>("/ingestion/text", {
    method: "POST",
    body: JSON.stringify({
      content,
      memory_type: memoryType,
      metadata,
    }),
  });
}

export { API_BASE };
