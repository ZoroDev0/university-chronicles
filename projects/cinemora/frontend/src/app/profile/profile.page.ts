import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../core/auth/auth.service';
import { MaturityLevel } from '../core/models';
import { ProfileService } from '../core/services/catalog.services';
import { ToastService, errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';

const COLORS = ['#E11D2E', '#F97316', '#F5C518', '#22C55E', '#14B8A6', '#3B82F6', '#8B5CF6', '#EC4899'];

@Component({
  selector: 'app-profile-page',
  imports: [ReactiveFormsModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <span class="eyebrow">Account</span>
          <h1>Profile &amp; settings</h1>
          <p>{{ auth.user()?.email }} · {{ auth.user()?.role === 'ADMIN' ? 'Administrator' : 'Member' }}</p>
        </div>
      </div>

      <form class="panel" [formGroup]="form" (ngSubmit)="save()">
        <div class="preview">
          <span class="avatar" [style.background]="form.controls.avatarColor.value">{{ (form.controls.displayName.value || '?').charAt(0).toUpperCase() }}</span>
          <div>
            <strong>{{ form.controls.displayName.value || 'Your name' }}</strong>
            <span class="muted">Profile preview</span>
          </div>
        </div>

        <div class="field">
          <label for="displayName">Display name</label>
          <input id="displayName" class="input" formControlName="displayName" [class.invalid]="form.controls.displayName.invalid && form.controls.displayName.touched" />
          @if (form.controls.displayName.invalid && form.controls.displayName.touched) { <span class="error">Display name is required (max 60 characters).</span> }
        </div>

        <div class="field">
          <label>Avatar colour</label>
          <div class="swatches">
            @for (c of colors; track c) {
              <button type="button" [style.background]="c" [class.on]="form.controls.avatarColor.value === c"
                      (click)="form.controls.avatarColor.setValue(c)" [attr.aria-label]="'Colour ' + c"></button>
            }
          </div>
        </div>

        <div class="field">
          <label for="maturity">Maturity setting</label>
          <select id="maturity" class="input" formControlName="maturityLevel">
            <option value="ADULT">All maturity ratings</option>
            <option value="TEEN">Teens: up to PG-13 / TV-14</option>
            <option value="KIDS">Kids: G and PG only</option>
          </select>
          <span class="hint">Enforced by the server: restricted titles cannot be streamed and are excluded from AI recommendations.</span>
        </div>

        <div class="field">
          <label for="lang">Preferred language (optional)</label>
          <input id="lang" class="input" formControlName="preferredLanguage" placeholder="e.g. English" />
        </div>

        <button type="submit" class="btn btn-primary" [disabled]="saving() || form.invalid"><app-icon name="check" /> Save changes</button>
      </form>
    </div>
  `,
  styles: `
    form { max-width: 620px; }
    .preview { display: flex; align-items: center; gap: 16px; margin-bottom: 26px; }
    .preview strong { display: block; font-size: 1.1rem; }
    .avatar { width: 64px; height: 64px; border-radius: 14px; display: grid; place-items: center; font-family: var(--font-display); font-weight: 900; font-size: 1.8rem; color: #fff; }
    .swatches { display: flex; gap: 10px; flex-wrap: wrap; }
    .swatches button { width: 36px; height: 36px; border-radius: 10px; border: 2px solid transparent; cursor: pointer; transition: transform .15s; }
    .swatches button:hover { transform: scale(1.08); }
    .swatches button.on { border-color: #fff; box-shadow: 0 0 0 3px rgba(255,255,255,.2); }
  `,
})
export class ProfilePage {
  protected readonly auth = inject(AuthService);
  private readonly profiles = inject(ProfileService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly colors = COLORS;
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    displayName: [this.auth.user()?.displayName ?? '', [Validators.required, Validators.maxLength(60)]],
    avatarColor: [this.normaliseColor(this.auth.user()?.avatarColor)],
    maturityLevel: [(this.auth.user()?.maturityLevel ?? 'ADULT') as MaturityLevel],
    preferredLanguage: [''],
  });

  protected save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.profiles
      .update({ ...v, displayName: v.displayName.trim(), preferredLanguage: v.preferredLanguage.trim() || null })
      .subscribe({
        next: (user) => {
          this.auth.setUser(user);
          this.saving.set(false);
          this.toast.success('Profile updated');
        },
        error: (e) => {
          this.saving.set(false);
          this.toast.error(errorMessage(e));
        },
      });
  }

  private normaliseColor(c?: string): string {
    return c && /^#[0-9A-Fa-f]{6}$/.test(c) ? c.toUpperCase() : COLORS[0];
  }
}
