import { useAdminAuth, type AdminUser } from "@/store/useAdminAuth";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta: { request_id?: string; page?: number; limit?: number; total?: number };
}

export class AdminApiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function tryRefresh(): Promise<string | null> {
  const { refreshToken, setSession, clearSession } = useAdminAuth.getState();
  if (!refreshToken) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) {
      clearSession();
      return null;
    }
    const json = (await res.json()) as ApiEnvelope<{
      access_token: string;
      refresh_token: string;
      user: AdminUser;
    }>;
    setSession(json.data.access_token, json.data.refresh_token, json.data.user);
    return json.data.access_token;
  } catch {
    clearSession();
    return null;
  }
}

export async function adminFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean; skipRetry?: boolean } = {}
): Promise<ApiEnvelope<T>> {
  const { auth = true, skipRetry = false, headers: rawHeaders, ...rest } = options;
  const headers = new Headers(rawHeaders);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (auth && typeof window !== "undefined") {
    const token = useAdminAuth.getState().accessToken;
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    cache: "no-store",
  });

  if (res.status === 401 && auth && !skipRetry && typeof window !== "undefined") {
    const fresh = await tryRefresh();
    if (fresh) {
      headers.set("Authorization", `Bearer ${fresh}`);
      return adminFetch<T>(path, { ...options, headers, skipRetry: true });
    }
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new AdminApiError(
      payload?.error?.code || `HTTP_${res.status}`,
      payload?.error?.message || "Request failed",
      res.status
    );
  }
  return payload as ApiEnvelope<T>;
}
