import { DestroyRef, Signal, computed, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { ApiProblemError } from '../models/api.models';
import { toApiProblem } from '../http/api-problem';
import { environment } from '../../../environments/environment';

export type RequestStatus = 'idle' | 'loading' | 'success' | 'error';

/**
 * Signal-backed state for one logical request slot.
 *
 * - Latest wins: starting a new load unsubscribes the previous one, which aborts the
 *   in-flight HttpClient request so a slow, stale response can never overwrite newer state.
 * - Always terminates: every path ends in success or error, so loaders cannot spin forever.
 * - Cleans up with the owning component (DestroyRef), preventing subscription leaks.
 */
export class RequestState<T> {
  private readonly _data = signal<T | null>(null);
  private readonly _status = signal<RequestStatus>('idle');
  private readonly _error = signal<ApiProblemError | null>(null);
  private sub: Subscription | null = null;

  readonly data: Signal<T | null> = this._data.asReadonly();
  readonly status: Signal<RequestStatus> = this._status.asReadonly();
  readonly error: Signal<ApiProblemError | null> = this._error.asReadonly();
  readonly loading = computed(() => this._status() === 'loading');
  /** True only before the first response — use for skeletons, not for refresh spinners. */
  readonly initialLoading = computed(() => this._status() === 'loading' && this._data() === null);

  constructor(destroyRef: DestroyRef) {
    destroyRef.onDestroy(() => this.cancel());
  }

  /**
   * @param keepData keep showing the previous data while reloading (refresh), default true.
   */
  load(source: Observable<T>, opts: { keepData?: boolean; onSuccess?: (v: T) => void; onError?: (e: ApiProblemError) => void } = {}): void {
    this.cancel();
    if (opts.keepData === false) this._data.set(null);
    this._status.set('loading');
    this._error.set(null);
    this.sub = source.subscribe({
      next: (value) => {
        this._data.set(value);
        this._status.set('success');
        opts.onSuccess?.(value);
      },
      error: (err: unknown) => {
        const problem = toApiProblem(err, environment.apiBaseUrl);
        this._error.set(problem);
        this._status.set('error');
        opts.onError?.(problem);
      },
      complete: () => {
        // An observable completing without emitting (e.g. EMPTY) must not leave a spinner.
        if (this._status() === 'loading') this._status.set('success');
      },
    });
  }

  set(value: T | null): void {
    this.cancel();
    this._data.set(value);
    this._error.set(null);
    this._status.set(value === null ? 'idle' : 'success');
  }

  reset(): void {
    this.set(null);
  }

  cancel(): void {
    this.sub?.unsubscribe();
    this.sub = null;
    if (this._status() === 'loading') this._status.set(this._data() === null ? 'idle' : 'success');
  }
}

/** Convenience factory usable in field initializers (injection context). */
export function requestState<T>(): RequestState<T> {
  return new RequestState<T>(inject(DestroyRef));
}
