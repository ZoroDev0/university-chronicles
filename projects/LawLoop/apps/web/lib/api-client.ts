/**
 * All requests go to the same origin (/api/...). Next.js proxies them to the
 * FastAPI service (see next.config.ts), and the session travels in an
 * HTTP-only cookie the browser attaches automatically. No tokens are stored
 * in JavaScript-accessible storage.
 */

export class ApiError extends Error {
  status: number;
  detail: string;
  code?: string;
  data?: Record<string, unknown>;
  constructor(status: number, detail: string, code?: string, data?: Record<string, unknown>) {
    super(detail);
    this.status = status;
    this.detail = detail;
    this.code = code;
    this.data = data;
  }
}

type ErrorBody = { detail?: unknown } | string | null;

function parseError(status: number, body: ErrorBody): ApiError {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = body.detail;
    if (typeof detail === "string") return new ApiError(status, detail);
    if (Array.isArray(detail)) {
      // FastAPI validation errors
      const msg = detail
        .map((d) => (d && typeof d === "object" && "msg" in d ? String((d as { msg: unknown }).msg) : String(d)))
        .join("; ");
      return new ApiError(status, msg.replace(/^Value error, /, ""));
    }
    if (detail && typeof detail === "object") {
      const d = detail as Record<string, unknown>;
      return new ApiError(status, String(d.message ?? "Request failed."), d.code ? String(d.code) : undefined, d);
    }
  }
  if (status === 502 || status === 503 || status === 504) {
    return new ApiError(status, "The LawLoop API is not reachable. Make sure the backend is running.");
  }
  // Unhandled server errors arrive as the bare text "Internal Server Error"; say something useful instead.
  if (status >= 500) {
    return new ApiError(status, "The server ran into a problem. Please try again in a moment.");
  }
  if (typeof body === "string" && body && !body.trimStart().startsWith("<")) return new ApiError(status, body);
  return new ApiError(status, `Request failed (${status}).`);
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  let res: Response;
  try {
    res = await fetch(path, { ...options, headers, credentials: "same-origin" });
  } catch {
    throw new ApiError(0, "Network error. Check your connection and try again.");
  }
  if (res.status === 204) return undefined as T;

  const isJson = (res.headers.get("content-type") || "").includes("application/json");
  const data = isJson ? await res.json().catch(() => null) : await res.text().catch(() => "");
  if (!res.ok) throw parseError(res.status, data as ErrorBody);
  return data as T;
}

export interface UploadHandle<T> {
  promise: Promise<T>;
  abort: () => void;
}

/** Multipart upload with real progress events (fetch cannot report upload progress). */
export function uploadWithProgress<T>(
  path: string,
  form: FormData,
  onProgress?: (fraction: number) => void
): UploadHandle<T> {
  const xhr = new XMLHttpRequest();
  const promise = new Promise<T>((resolve, reject) => {
    xhr.open("POST", path);
    xhr.withCredentials = true;
    xhr.responseType = "text";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        body = xhr.responseText;
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body as T);
      else reject(parseError(xhr.status, body as ErrorBody));
    };
    xhr.onerror = () => reject(new ApiError(0, "Upload failed. Check your connection."));
    xhr.onabort = () => reject(new ApiError(0, "Upload cancelled."));
    xhr.send(form);
  });
  return { promise, abort: () => xhr.abort() };
}

export function errorMessage(err: unknown, fallback = "Something went wrong."): string {
  if (err instanceof ApiError) return err.detail;
  if (err instanceof Error) return err.message;
  return fallback;
}
