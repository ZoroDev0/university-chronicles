import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Genre } from '../core/models';
import { AdminService } from '../core/services/catalog.services';
import { MovieService } from '../core/services/movie.service';
import { ConfirmService, ToastService, errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';

@Component({
  selector: 'app-genres-admin-page',
  imports: [FormsModule, IconComponent, LoadingSpinnerComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div><span class="eyebrow">Taxonomy</span><h1>Genres</h1><p>Genres drive browsing rows, filters and AI genre matching.</p></div>
    </div>

    <form class="add panel" (submit)="$event.preventDefault(); create()">
      <input class="input" [(ngModel)]="newName" name="newName" placeholder="New genre name, e.g. Documentary" maxlength="60" aria-label="New genre name" />
      <button type="submit" class="btn btn-primary" [disabled]="!newName.trim()"><app-icon name="plus" /> Add genre</button>
    </form>

    @if (loading()) {
      <app-loading-spinner />
    } @else if (error()) {
      <app-error-state [message]="error()!" (retry)="load()" />
    } @else {
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Name</th><th>Slug</th><th></th></tr></thead>
          <tbody>
            @for (g of genres(); track g.id) {
              <tr>
                <td>
                  @if (editing() === g.id) {
                    <input class="input inline" [(ngModel)]="editName" (keydown.enter)="saveEdit(g)" (keydown.escape)="editing.set(null)" aria-label="Genre name" />
                  } @else { <strong>{{ g.name }}</strong> }
                </td>
                <td class="muted">{{ g.slug }}</td>
                <td class="actions">
                  @if (editing() === g.id) {
                    <button type="button" class="btn btn-primary btn-sm" (click)="saveEdit(g)"><app-icon name="check" /> Save</button>
                    <button type="button" class="btn btn-ghost btn-sm" (click)="editing.set(null)">Cancel</button>
                  } @else {
                    <button type="button" class="btn btn-ghost btn-sm" (click)="startEdit(g)"><app-icon name="edit" /> Rename</button>
                    <button type="button" class="btn btn-danger btn-sm" (click)="remove(g)" aria-label="Delete"><app-icon name="trash" /></button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    .add { display: flex; gap: 10px; padding: 16px; margin-bottom: 18px; max-width: 640px; }
    .inline { height: 36px; max-width: 280px; }
    .actions { text-align: right; white-space: nowrap; } .actions > * { margin-left: 6px; }
  `,
})
export class GenresAdminPage {
  private readonly admin = inject(AdminService);
  private readonly movies = inject(MovieService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly genres = signal<Genre[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly editing = signal<number | null>(null);
  protected newName = '';
  protected editName = '';

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.genres().subscribe({
      next: (g) => {
        this.genres.set(g);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e));
      },
    });
  }

  protected create(): void {
    const name = this.newName.trim();
    if (!name) return;
    this.admin.createGenre(name).subscribe({
      next: (g) => {
        this.newName = '';
        this.genres.update((list) => [...list, g].sort((a, b) => a.name.localeCompare(b.name)));
        this.movies.invalidateGenres();
        this.toast.success(`Added genre “${g.name}”`);
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }

  protected startEdit(g: Genre): void {
    this.editing.set(g.id);
    this.editName = g.name;
  }

  protected saveEdit(g: Genre): void {
    const name = this.editName.trim();
    if (!name || name === g.name) {
      this.editing.set(null);
      return;
    }
    this.admin.updateGenre(g.id, name).subscribe({
      next: (updated) => {
        this.genres.update((list) => list.map((x) => (x.id === g.id ? updated : x)));
        this.editing.set(null);
        this.movies.invalidateGenres();
        this.toast.success('Genre renamed');
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }

  protected async remove(g: Genre): Promise<void> {
    const ok = await this.confirm.ask({
      title: `Delete genre “${g.name}”?`,
      message: 'Genres that are still assigned to movies cannot be deleted.',
      confirmLabel: 'Delete genre',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteGenre(g.id).subscribe({
      next: () => {
        this.genres.update((list) => list.filter((x) => x.id !== g.id));
        this.movies.invalidateGenres();
        this.toast.success('Genre deleted');
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }
}
