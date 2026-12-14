"use client";

/**
 * One API client for every admin page.
 * It reads the session token and the active branch once, so pages do not
 * repeat the same fetch code with different headers.
 */
function csrfFromCookie(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.split("; ").find((item) => item.startsWith("tiyma_csrf="));
  return match ? decodeURIComponent(match.slice("tiyma_csrf=".length)) : "";
}

function authHeaders(): Record<string, string> {
  if (typeof window === "undefined") return { "Content-Type": "application/json" };
  const token = localStorage.getItem("tiyma_session") || "";
  const branchId = localStorage.getItem("tiyma_branch") || "";
  const csrf = csrfFromCookie();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(branchId ? { "x-branch-id": branchId } : {}),
    ...(csrf ? { "x-tiyma-csrf": csrf } : {})
  };
}

async function read<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error || "دریافت اطلاعات انجام نشد.");
  return data as T;
}

export async function apiGet<T>(path: string, params: Record<string, string | undefined> = {}): Promise<T> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, value);
  }
  const suffix = query.toString();
  const response = await fetch(`${path}${suffix ? `?${suffix}` : ""}`, {
    headers: authHeaders(),
    cache: "no-store"
  });
  return read<T>(response);
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body)
  });
  return read<T>(response);
}

export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify(body)
  });
  return read<T>(response);
}

export function errorMessage(reason: unknown, fallback = "ارتباط با سرور برقرار نشد."): string {
  return reason instanceof Error && reason.message ? reason.message : fallback;
}
