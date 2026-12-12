import { HttpErrorResponse } from '@angular/common/http';
import { ApiProblemError } from '../models/api.models';

/**
 * Converts any HTTP failure into the RFC 7807-style problem shape the backend emits
 * (GlobalExceptionHandler). Status-specific fallbacks keep messages meaningful when the
 * body is missing (proxy failures, aborted requests, non-JSON error pages).
 */
export function toApiProblem(err: unknown, apiBase: string): ApiProblemError {
  if (isApiProblem(err)) return err;

  if (err instanceof HttpErrorResponse) {
    const body = parseBody(err.error);
    // A JSON body with title/detail (ProblemDetail) or status (actuator health) proves the
    // API process answered, even with a 5xx.
    const hasProblemBody =
      !!body &&
      (typeof body['title'] === 'string' || typeof body['detail'] === 'string' || typeof body['status'] === 'string');

    // Status 0 = network failure / CORS / server down. The Angular dev proxy answers
    // 500/502/503/504 with an empty body when the API process is not running.
    const unreachable =
      err.status === 0 || ([500, 502, 503, 504].includes(err.status) && !hasProblemBody);
    if (unreachable) {
      return {
        status: err.status,
        title: 'Backend unreachable',
        detail: `The API at ${apiBase} did not respond. Start the Spring Boot api-server (port 8080) with PostgreSQL, then retry.`,
        unreachable: true,
        kind: 'network',
      };
    }

    const fallback = STATUS_FALLBACK[err.status];
    return {
      status: err.status,
      title: str(body?.['title']) ?? fallback?.title ?? (err.statusText || 'Request failed'),
      detail: str(body?.['detail']) ?? str(body?.['message']) ?? fallback?.detail ?? err.message,
      requestId: str(body?.['requestId']),
      fieldErrors: Array.isArray(body?.['fieldErrors'])
        ? (body!['fieldErrors'] as { field: string; message: string }[])
        : undefined,
      kind: kindFor(err.status),
      raw: body ?? undefined,
    };
  }

  return {
    status: -1,
    title: 'Unexpected client error',
    detail: err instanceof Error ? err.message : String(err),
    kind: 'client',
  };
}

export function isApiProblem(value: unknown): value is ApiProblemError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    'title' in value &&
    'detail' in value &&
    !(value instanceof HttpErrorResponse)
  );
}

function kindFor(status: number): ApiProblemError['kind'] {
  if (status === 400 || status === 422) return 'validation';
  if (status === 401 || status === 403) return 'auth';
  if (status === 404) return 'not-found';
  if (status === 409) return 'conflict';
  if (status === 413) return 'validation';
  if (status === 429) return 'rate-limited';
  if (status >= 500) return 'server';
  return 'client';
}

const STATUS_FALLBACK: Record<number, { title: string; detail: string }> = {
  400: { title: 'Invalid request', detail: 'The server rejected the request parameters.' },
  401: { title: 'Authentication required', detail: 'This action requires an authenticated session.' },
  403: { title: 'Not permitted', detail: 'You do not have permission to perform this action.' },
  404: { title: 'Not found', detail: 'The requested resource does not exist or was deleted.' },
  409: { title: 'Conflict', detail: 'The resource is locked or was modified by another operation.' },
  413: { title: 'Upload too large', detail: 'The file exceeds the server upload limit.' },
  422: { title: 'Unprocessable request', detail: 'The request could not be processed.' },
  429: { title: 'Queue full', detail: 'Too many queued jobs. Wait for running work to finish and retry.' },
  500: { title: 'Server error', detail: 'The server failed while processing the request.' },
};

function parseBody(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;
  if (typeof raw === 'object' && !(raw instanceof Blob)) return raw as Record<string, unknown>;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === 'object' && parsed ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.length > 0 ? v : undefined;
}
