import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { ToastService, errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { LoadingSpinnerComponent } from '../shared/states.component';
import { AuthShellComponent } from './auth-shell.component';

/** Mirrors the backend rule: 8-72 chars with at least one letter and one digit. */
export function passwordStrength(control: AbstractControl): ValidationErrors | null {
  const v = String(control.value ?? '');
  if (!v) return null;
  if (v.length < 8 || v.length > 72) return { length: true };
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return { mix: true };
  return null;
}

function matchPassword(group: AbstractControl): ValidationErrors | null {
  const pw = group.get('password')?.value;
  const confirm = group.get('confirm')?.value;
  return confirm && pw !== confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent, IconComponent, LoadingSpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-shell>
      <h2>Create your account</h2>
      <p class="muted sub">Free for the demo. No card required.</p>

      @if (error()) {
        <div class="notice" role="alert"><app-icon name="alert" [size]="18" /> {{ error() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field">
          <label for="name">Display name</label>
          <input id="name" class="input" formControlName="displayName" autocomplete="nickname" [class.invalid]="invalid('displayName')" placeholder="What should we call you?" />
          @if (invalid('displayName')) { <span class="error">Display name is required (max 60 characters).</span> }
        </div>
        <div class="field">
          <label for="email">Email</label>
          <input id="email" class="input" type="email" formControlName="email" autocomplete="email" [class.invalid]="invalid('email')" placeholder="you@example.com" />
          @if (invalid('email')) { <span class="error">Enter a valid email address.</span> }
        </div>
        <div class="field">
          <label for="password">Password</label>
          <input id="password" class="input" type="password" formControlName="password" autocomplete="new-password" [class.invalid]="invalid('password')" placeholder="At least 8 characters" />
          @if (invalid('password')) {
            <span class="error">Use 8–72 characters with at least one letter and one number.</span>
          } @else {
            <span class="hint">8–72 characters, including a letter and a number.</span>
          }
        </div>
        <div class="field">
          <label for="confirm">Confirm password</label>
          <input id="confirm" class="input" type="password" formControlName="confirm" autocomplete="new-password"
                 [class.invalid]="form.hasError('mismatch') && form.controls.confirm.touched" placeholder="Repeat password" />
          @if (form.hasError('mismatch') && form.controls.confirm.touched) { <span class="error">Passwords do not match.</span> }
        </div>
        <button type="submit" class="btn btn-primary btn-lg full" [disabled]="loading()">
          @if (loading()) { <app-loading-spinner [inline]="true" label="" /> Creating account… } @else { Get started }
        </button>
      </form>

      <p class="switch">Already have an account? <a routerLink="/login">Sign in</a></p>
    </app-auth-shell>
  `,
  styleUrl: './auth-form.scss',
})
export class RegisterPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  /** Pre-filled from the landing page's "Get Started" box. */
  readonly email = input<string | undefined>();

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group(
    {
      displayName: ['', [Validators.required, Validators.maxLength(60)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, passwordStrength]],
      confirm: ['', Validators.required],
    },
    { validators: matchPassword },
  );

  ngOnInit(): void {
    const email = this.email()?.trim();
    if (email) this.form.controls.email.setValue(email);
  }

  protected invalid(name: 'displayName' | 'email' | 'password'): boolean {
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
    const { email, password, displayName } = this.form.getRawValue();
    this.auth.register(email, password, displayName.trim()).subscribe({
      next: (r) => {
        this.toast.success(`Welcome to CINEMORA, ${r.user.displayName}!`);
        void this.router.navigateByUrl('/');
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e, 'Registration failed.'));
      },
    });
  }
}
