import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { LoadingSpinnerComponent } from '../shared/states.component';
import { AuthShellComponent } from './auth-shell.component';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent, IconComponent, LoadingSpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-shell>
      <h2>Sign in</h2>
      <p class="muted sub">Welcome back. Pick up right where you left off.</p>

      @if (expired()) {
        <div class="notice info"><app-icon name="clock" [size]="18" /> Your session expired. Please sign in again.</div>
      }
      @if (error()) {
        <div class="notice" role="alert"><app-icon name="alert" [size]="18" /> {{ error() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field">
          <label for="email">Email</label>
          <input id="email" class="input" type="email" formControlName="email" autocomplete="email"
                 [class.invalid]="invalid('email')" placeholder="you@example.com" />
          @if (invalid('email')) { <span class="error">Enter a valid email address.</span> }
        </div>
        <div class="field">
          <label for="password">Password</label>
          <div class="pw">
            <input id="password" class="input" [type]="showPassword() ? 'text' : 'password'" formControlName="password"
                   autocomplete="current-password" [class.invalid]="invalid('password')" placeholder="Your password" />
            <button type="button" class="toggle" (click)="showPassword.set(!showPassword())">{{ showPassword() ? 'Hide' : 'Show' }}</button>
          </div>
          @if (invalid('password')) { <span class="error">Password is required.</span> }
        </div>
        <button type="submit" class="btn btn-primary btn-lg full" [disabled]="loading()">
          @if (loading()) { <app-loading-spinner [inline]="true" label="" /> Signing in… } @else { Sign in }
        </button>
      </form>

      <p class="switch">New to CINEMORA? <a routerLink="/register">Create an account</a></p>
    </app-auth-shell>
  `,
  styleUrl: './auth-form.scss',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly returnUrl = input<string>('/');
  readonly expired = input<string | undefined>(undefined);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly showPassword = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected invalid(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        const target = this.returnUrl() && this.returnUrl().startsWith('/') ? this.returnUrl() : '/';
        void this.router.navigateByUrl(target);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e, 'Sign in failed.'));
      },
    });
  }
}
