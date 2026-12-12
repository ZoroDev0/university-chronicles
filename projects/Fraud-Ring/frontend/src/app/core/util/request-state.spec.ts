import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef } from '@angular/core';
import { EMPTY, Subject, throwError } from 'rxjs';
import { RequestState } from './request-state';

function fakeDestroyRef(): DestroyRef & { destroy(): void } {
  const callbacks: (() => void)[] = [];
  return {
    onDestroy: (cb: () => void) => {
      callbacks.push(cb);
      return () => undefined;
    },
    destroy: () => callbacks.forEach((c) => c()),
    destroyed: false,
  } as unknown as DestroyRef & { destroy(): void };
}

describe('RequestState', () => {
  it('latest request wins: a stale response can never overwrite newer data', () => {
    const state = new RequestState<string>(fakeDestroyRef());
    const first = new Subject<string>();
    const second = new Subject<string>();
    state.load(first);
    state.load(second);
    expect(first.observed).toBe(false); // previous request was unsubscribed (HttpClient aborts it)
    second.next('new');
    first.next('stale');
    expect(state.data()).toBe('new');
    expect(state.status()).toBe('success');
  });

  it('always terminates: errors end loading and expose a normalized problem', () => {
    const state = new RequestState<string>(fakeDestroyRef());
    state.load(throwError(() => new HttpErrorResponse({ status: 404, error: { title: 'Not Found', detail: 'gone' } })));
    expect(state.loading()).toBe(false);
    expect(state.status()).toBe('error');
    expect(state.error()?.status).toBe(404);
    expect(state.error()?.detail).toBe('gone');
  });

  it('does not spin forever when a source completes without emitting', () => {
    const state = new RequestState<string>(fakeDestroyRef());
    state.load(EMPTY);
    expect(state.loading()).toBe(false);
  });

  it('keeps previous data during refresh unless keepData is false', () => {
    const state = new RequestState<string>(fakeDestroyRef());
    state.set('old');
    const s = new Subject<string>();
    state.load(s);
    expect(state.data()).toBe('old');
    expect(state.initialLoading()).toBe(false);
    state.load(new Subject<string>(), { keepData: false });
    expect(state.data()).toBeNull();
    expect(state.initialLoading()).toBe(true);
  });

  it('cancels in-flight work when the owner is destroyed', () => {
    const ref = fakeDestroyRef();
    const state = new RequestState<string>(ref);
    const s = new Subject<string>();
    state.load(s);
    ref.destroy();
    expect(s.observed).toBe(false);
  });
});
