/*
 * The API client (Stage 3, golden rule D11). Every request carries the acting
 * persona in the X-Ripple-Actor header: in the synthetic demo the persona
 * switcher chooses who is acting, and the server checks every right itself
 * (D06). It is not sign-in.
 *
 * A failed request throws an ApiError with the server's own message, so a
 * screen can show why (403 not allowed, 404 not found, 409 conflict with the
 * current facts, 422 invalid input). Nothing here falls back to stored data:
 * the implementation plan forbids reporting a save that did not happen.
 */
export class ApiError extends Error {
  status: number;
  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
  }
}

const UNREACHABLE = "The Ripple service is not reachable. Start the backend (backend/README.md) and retry.";

let actor = "USR-001";
export const setActor = (id: string) => {
  actor = id;
};
export const currentActor = () => actor;

// `headers` (15 Oct 2026) adds request headers for one call; the Assistant tab
// uses it to send a visitor's own model settings (assistant-client.ts).
export async function api(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<any> {
  let res: Response;
  try {
    res = await fetch("/api" + path, {
      method,
      headers: {
        "X-Ripple-Actor": actor,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, UNREACHABLE);
  }
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  // The dev and preview servers forward /api (vite.config.ts); when the service
  // is not running, the forwarder answers with an empty 5xx instead of a network
  // error and no body. The service itself always answers with a body.
  if (!res.ok && !text && res.status >= 500) throw new ApiError(res.status, UNREACHABLE);
  if (!res.ok) {
    const detail =
      (json && (typeof json.detail === "string" ? json.detail : json.detail?.[0]?.msg)) ||
      `Request failed (${res.status})`;
    throw new ApiError(res.status, detail);
  }
  return json;
}

export const get = (path: string) => api("GET", path);
export const post = (path: string, body: unknown = {}) => api("POST", path, body);
export const put = (path: string, body: unknown = {}) => api("PUT", path, body);
export const del = (path: string) => api("DELETE", path);
