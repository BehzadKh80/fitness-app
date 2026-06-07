/** Base URL of the HTTP API used in web mode (empty = same origin). */
const BASE = import.meta.env.VITE_API_BASE_URL ?? "";

type Method = "GET" | "POST" | "PUT" | "DELETE";

/**
 * Minimal fetch wrapper for the web transport. Throws an `Error` carrying the
 * server's response text on non-2xx so the react-query `onError` handlers in
 * `hooks.ts` surface it the same way a rejected `invoke()` does.
 */
export async function http<T>(
  method: Method,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(detail || `${method} ${path} failed (${res.status})`);
  }

  // 204 / empty body → void-returning calls.
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
