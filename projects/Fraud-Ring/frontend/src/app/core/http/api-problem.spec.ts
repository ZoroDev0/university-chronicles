import { HttpErrorResponse } from '@angular/common/http';
import { isApiProblem, toApiProblem } from './api-problem';

const base = '/api/v1';

describe('toApiProblem', () => {
  it('treats status 0 as an unreachable backend', () => {
    const p = toApiProblem(new HttpErrorResponse({ status: 0 }), base);
    expect(p.unreachable).toBe(true);
    expect(p.kind).toBe('network');
  });

  it('treats an empty 502/504 from the dev proxy as unreachable', () => {
    expect(toApiProblem(new HttpErrorResponse({ status: 504, error: null }), base).unreachable).toBe(true);
    expect(toApiProblem(new HttpErrorResponse({ status: 502, error: '' }), base).unreachable).toBe(true);
  });

  it('keeps a 503 health body ({status: DOWN}) as an answered response', () => {
    const p = toApiProblem(new HttpErrorResponse({ status: 503, error: { status: 'DOWN' } }), base);
    expect(p.unreachable).toBeFalsy();
    expect(p.raw?.['status']).toBe('DOWN');
    expect(p.kind).toBe('server');
  });

  it('carries validation field errors from a 400 ProblemDetail', () => {
    const p = toApiProblem(
      new HttpErrorResponse({
        status: 400,
        error: { title: 'Validation failed', detail: 'Invalid request', requestId: 'req_1', fieldErrors: [{ field: 'name', message: 'must not be blank' }] },
      }),
      base
    );
    expect(p.kind).toBe('validation');
    expect(p.fieldErrors).toEqual([{ field: 'name', message: 'must not be blank' }]);
    expect(p.requestId).toBe('req_1');
  });

  it('falls back to status-specific messages when the body is empty', () => {
    const p = toApiProblem(new HttpErrorResponse({ status: 429, error: null }), base);
    expect(p.kind).toBe('rate-limited');
    expect(p.title.length).toBeGreaterThan(0);
    expect(p.detail.length).toBeGreaterThan(0);
  });

  it('parses JSON error bodies delivered as text', () => {
    const p = toApiProblem(new HttpErrorResponse({ status: 404, error: JSON.stringify({ title: 'Not Found', detail: 'Dataset not found' }) }), base);
    expect(p.detail).toBe('Dataset not found');
    expect(p.kind).toBe('not-found');
  });

  it('is idempotent for already-normalized problems', () => {
    const once = toApiProblem(new HttpErrorResponse({ status: 409, error: { title: 'Conflict', detail: 'x' } }), base);
    expect(isApiProblem(once)).toBe(true);
    expect(toApiProblem(once, base)).toBe(once);
  });
});
