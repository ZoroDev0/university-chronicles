import { Component, input } from '@angular/core';
import { ApiError } from '../core/api.service';
import { DISCLAIMER } from '../core/models';

@Component({
  selector: 'app-disclaimer',
  template: `<div class="disclaimer" role="note" data-testid="disclaimer">{{ text() }}</div>`,
})
export class DisclaimerComponent {
  readonly text = input(DISCLAIMER);
}

@Component({
  selector: 'app-loading',
  template: `<div class="loading" role="status"><span class="spinner"></span> {{ label() }}</div>`,
})
export class LoadingComponent {
  readonly label = input('Loading…');
}

@Component({
  selector: 'app-error',
  template: `
    @if (error(); as e) {
      <div class="error" role="alert" data-testid="error">
        <strong>{{ e.title }}</strong>
        <div>{{ e.detail }}</div>
        @if (e.fieldErrors) {
          <ul>
            @for (f of fields(e); track f[0]) {
              <li>{{ f[0] }}: {{ f[1] }}</li>
            }
          </ul>
        }
      </div>
    }
  `,
})
export class ErrorComponent {
  readonly error = input<ApiError | null>(null);
  fields(e: ApiError): [string, string][] {
    return Object.entries(e.fieldErrors ?? {});
  }
}

export function pct(v: number | null | undefined, digits = 1): string {
  return v == null ? '–' : `${(v * 100).toFixed(digits)}%`;
}

export function num(v: number | null | undefined, digits = 3): string {
  return v == null ? '–' : v.toFixed(digits);
}
