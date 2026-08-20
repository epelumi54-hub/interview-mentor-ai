export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const method = (options.method || "GET").toUpperCase();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (method !== "GET") {
    headers["x-imai-client"] = "1";
    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
  }

  return fetch(url, { ...options, headers, credentials: "same-origin" });
}

export async function apiPost<T = any>(url: string, body?: unknown): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await apiFetch(url, {
    method: "POST",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function apiGet<T = any>(url: string): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await apiFetch(url);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}
