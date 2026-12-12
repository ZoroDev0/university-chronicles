import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AuthService } from '../core/auth/auth.service';
import { AdminUser, Role } from '../core/models';
import { AdminService } from '../core/services/catalog.services';
import { ConfirmService, ToastService, errorMessage } from '../core/services/ui.services';
import { TimeAgoPipe } from '../shared/pipes';
import { ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';

@Component({
  selector: 'app-users-admin-page',
  imports: [TimeAgoPipe, LoadingSpinnerComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div><span class="eyebrow">Accounts</span><h1>Users</h1><p>Promote trusted users to administrators or revoke admin access.</p></div>
    </div>
    @if (loading()) {
      <app-loading-spinner />
    } @else if (error()) {
      <app-error-state [message]="error()!" (retry)="load()" />
    } @else {
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>User</th><th>Email</th><th>Joined</th><th>Role</th></tr></thead>
          <tbody>
            @for (u of users(); track u.id) {
              <tr>
                <td><strong>{{ u.displayName }}</strong> @if (u.id === auth.user()?.id) { <span class="badge">YOU</span> }</td>
                <td class="muted">{{ u.email }}</td>
                <td class="muted">{{ u.createdAt | timeAgo }}</td>
                <td>
                  <select class="input role" [value]="u.role" [disabled]="u.id === auth.user()?.id"
                          (change)="changeRole(u, $any($event.target).value, $event)" aria-label="Role">
                    <option value="USER">User</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `.role { height: 36px; width: 130px; }`,
})
export class UsersAdminPage {
  protected readonly auth = inject(AuthService);
  private readonly admin = inject(AdminService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly users = signal<AdminUser[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.users(0, 100).subscribe({
      next: (p) => {
        this.users.set(p.content);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e));
      },
    });
  }

  protected async changeRole(u: AdminUser, role: Role, event: Event): Promise<void> {
    const select = event.target as HTMLSelectElement;
    const ok = await this.confirm.ask({
      title: role === 'ADMIN' ? `Make ${u.displayName} an admin?` : `Remove admin access from ${u.displayName}?`,
      message: role === 'ADMIN' ? 'Admins can create, edit and delete catalogue content and manage users.' : 'They will lose access to the admin console immediately.',
      confirmLabel: role === 'ADMIN' ? 'Grant admin' : 'Revoke admin',
      danger: role !== 'ADMIN',
    });
    if (!ok) {
      select.value = u.role;
      return;
    }
    this.admin.changeRole(u.id, role).subscribe({
      next: (updated) => {
        this.users.update((list) => list.map((x) => (x.id === u.id ? updated : x)));
        this.toast.success(`${updated.displayName} is now ${updated.role === 'ADMIN' ? 'an admin' : 'a regular user'}`);
      },
      error: (e) => {
        select.value = u.role;
        this.toast.error(errorMessage(e));
      },
    });
  }
}
