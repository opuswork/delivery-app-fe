import { adminToken, clearToken, getToken } from "@/lib/token";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4100";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Attach the device's Bearer token (default true), or the admin's ("admin"). */
  auth?: boolean | "admin";
  signal?: AbortSignal;
  /** Let the request finish after the page is hidden or closed (small bodies only). */
  keepalive?: boolean;
}

async function extractMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string | string[] };
    if (Array.isArray(data.message)) return data.message.join("\n");
    if (data.message) return data.message;
  } catch {
    // fall through to the generic message
  }
  return `요청에 실패했습니다. (${res.status})`;
}

export async function apiRequest<T>(
  path: string,
  { method = "GET", body, auth = true, signal, keepalive }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = auth === "admin" ? adminToken.get() : getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      keepalive,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(0, "서버에 연결할 수 없습니다.");
  }

  // An authenticated request rejected with 401 means the session is over.
  // Clearing the device token makes DeviceSession sign in again by itself;
  // clearing the admin token shows the dashboard's sign-in form.
  if (res.status === 401 && auth) {
    if (auth === "admin") adminToken.clear();
    else clearToken();
  }
  if (!res.ok) throw new ApiError(res.status, await extractMessage(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
