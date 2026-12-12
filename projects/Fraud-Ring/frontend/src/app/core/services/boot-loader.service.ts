import { Injectable } from '@angular/core';

/**
 * Drives the static #boot loader in index.html. Each stage is set only when the
 * corresponding lifecycle step actually begins, and the loader is always dismissed —
 * a failed backend check hands over to the app's own error states, never an endless spinner.
 */
@Injectable({ providedIn: 'root' })
export class BootLoaderService {
  private done = false;

  constructor() {
    const w = window as unknown as { __bootTimer?: number };
    if (w.__bootTimer) clearTimeout(w.__bootTimer);
  }

  stage(text: string): void {
    if (this.done) return;
    const el = document.getElementById('boot-status');
    if (el) el.textContent = text;
  }

  dismiss(): void {
    if (this.done) return;
    this.done = true;
    const boot = document.getElementById('boot');
    if (!boot) return;
    boot.classList.add('boot-out');
    boot.setAttribute('aria-busy', 'false');
    setTimeout(() => boot.remove(), 600);
  }

  get active(): boolean {
    return !this.done;
  }
}
