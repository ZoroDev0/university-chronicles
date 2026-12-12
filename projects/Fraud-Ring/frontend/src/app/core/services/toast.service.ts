import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  id: number;
  level: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  detail?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  readonly toasts = signal<ToastMessage[]>([]);

  /** Errors stay until dismissed by default so they are never missed. */
  show(level: ToastMessage['level'], title: string, detail?: string, durationMs?: number): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-3), { id, level, title, detail }]);
    const ttl = durationMs ?? (level === 'danger' ? 9000 : 4500);
    if (ttl > 0) this.timers.set(id, setTimeout(() => this.dismiss(id), ttl));
  }

  dismiss(id: number): void {
    const t = this.timers.get(id);
    if (t) clearTimeout(t);
    this.timers.delete(id);
    this.toasts.update((list) => list.filter((x) => x.id !== id));
  }
}
