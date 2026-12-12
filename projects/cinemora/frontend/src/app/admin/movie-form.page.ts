import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminMovie, Genre, MovieRequest, VideoAsset } from '../core/models';
import { AdminService } from '../core/services/catalog.services';
import { MovieService } from '../core/services/movie.service';
import { ConfirmService, ToastService, errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';

const URL_PATTERN = /^(https?:\/\/\S+|\/uploads\/[A-Za-z0-9._-]+)$/;
const RATINGS = ['G', 'PG', 'PG-13', 'R', 'NC-17', 'TV-Y', 'TV-G', 'TV-PG', 'TV-14', 'TV-MA'];

@Component({
  selector: 'app-movie-form-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, LoadingSpinnerComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './movie-form.page.html',
  styleUrl: './movie-form.page.scss',
})
export class MovieFormPage implements OnInit {
  private readonly admin = inject(AdminService);
  private readonly movies = inject(MovieService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);

  /** Absent on /admin/movies/new. */
  readonly id = input<string | undefined>();

  protected readonly ratings = RATINGS;
  protected readonly genres = signal<Genre[]>([]);
  protected readonly selectedGenres = signal<Set<number>>(new Set());
  protected readonly assets = signal<VideoAsset[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly uploading = signal<'posterUrl' | 'backdropUrl' | null>(null);
  protected readonly serverErrors = signal<Record<string, string>>({});
  protected readonly movieId = signal<number | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', [Validators.required, Validators.maxLength(4000)]],
    releaseYear: [new Date().getFullYear(), [Validators.required, Validators.min(1888), Validators.max(2100)]],
    durationMinutes: [100, [Validators.required, Validators.min(1), Validators.max(1000)]],
    rating: [7.0, [Validators.required, Validators.min(0), Validators.max(10)]],
    language: ['English', [Validators.required, Validators.maxLength(40)]],
    contentRating: ['PG-13', Validators.required],
    director: ['', Validators.maxLength(200)],
    castMembers: ['', Validators.maxLength(500)],
    themes: ['', Validators.maxLength(500)],
    mood: ['', Validators.maxLength(300)],
    posterUrl: ['', Validators.pattern(URL_PATTERN)],
    backdropUrl: ['', Validators.pattern(URL_PATTERN)],
    trailerUrl: ['', Validators.pattern(URL_PATTERN)],
    videoUrl: ['', Validators.pattern(URL_PATTERN)],
    featured: [false],
    trending: [false],
    popularity: [50, [Validators.min(0), Validators.max(100)]],
  });

  protected readonly assetForm = this.fb.nonNullable.group({
    assetType: ['FEATURE' as 'FEATURE' | 'TRAILER'],
    url: ['', [Validators.required, Validators.pattern(URL_PATTERN)]],
    quality: [''],
    label: [''],
  });

  ngOnInit(): void {
    this.admin.genres().subscribe({ next: (g) => this.genres.set(g) });
    const id = this.id();
    if (id) {
      this.movieId.set(Number(id));
      this.fetch();
    }
  }

  protected fetch(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.admin.movie(this.movieId()!).subscribe({
      next: (m) => {
        this.patch(m);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.loadError.set(errorMessage(e, 'Could not load this movie.'));
      },
    });
  }

  private patch(m: AdminMovie): void {
    this.form.patchValue({
      title: m.title, description: m.description, releaseYear: m.releaseYear, durationMinutes: m.durationMinutes,
      rating: m.rating, language: m.language, contentRating: m.contentRating, director: m.director ?? '',
      castMembers: m.castMembers ?? '', themes: m.themes ?? '', mood: m.mood ?? '', posterUrl: m.posterUrl ?? '',
      backdropUrl: m.backdropUrl ?? '', trailerUrl: m.trailerUrl ?? '', videoUrl: m.videoUrl ?? '',
      featured: m.featured, trending: m.trending, popularity: m.popularity,
    });
    this.selectedGenres.set(new Set(m.genres.map((g) => g.id)));
    this.assets.set(m.videoAssets);
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return (c.invalid && (c.touched || c.dirty)) || !!this.serverErrors()[name];
  }

  protected toggleGenre(id: number): void {
    this.selectedGenres.update((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected onFile(field: 'posterUrl' | 'backdropUrl', event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    (event.target as HTMLInputElement).value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      this.toast.error('Images must be 5 MB or smaller');
      return;
    }
    this.uploading.set(field);
    this.admin.upload(file).subscribe({
      next: (r) => {
        this.form.controls[field].setValue(r.url);
        this.form.controls[field].markAsDirty();
        this.uploading.set(null);
        this.toast.success('Image uploaded');
      },
      error: (e) => {
        this.uploading.set(null);
        this.toast.error(errorMessage(e, 'Upload failed'));
      },
    });
  }

  protected save(): void {
    this.serverErrors.set({});
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Please fix the highlighted fields');
      return;
    }
    const v = this.form.getRawValue();
    const blank = (s: string) => (s.trim() ? s.trim() : null);
    const body: MovieRequest = {
      ...v,
      title: v.title.trim(),
      description: v.description.trim(),
      director: blank(v.director), castMembers: blank(v.castMembers), themes: blank(v.themes), mood: blank(v.mood),
      posterUrl: blank(v.posterUrl), backdropUrl: blank(v.backdropUrl), trailerUrl: blank(v.trailerUrl), videoUrl: blank(v.videoUrl),
      genreIds: [...this.selectedGenres()],
    };
    this.saving.set(true);
    const id = this.movieId();
    const request = id ? this.admin.updateMovie(id, body) : this.admin.createMovie(body);
    request.subscribe({
      next: (m) => {
        this.saving.set(false);
        this.toast.success(id ? `Saved “${m.title}”` : `Created “${m.title}”`);
        if (!id) void this.router.navigate(['/admin/movies', m.id]);
        else this.patch(m);
      },
      error: (e) => {
        this.saving.set(false);
        const fieldErrors = (e?.error?.fieldErrors ?? {}) as Record<string, string>;
        this.serverErrors.set(fieldErrors);
        this.toast.error(errorMessage(e, 'Could not save the movie.'));
      },
    });
  }

  protected addAsset(): void {
    const id = this.movieId();
    if (!id || this.assetForm.invalid) {
      this.assetForm.markAllAsTouched();
      return;
    }
    const v = this.assetForm.getRawValue();
    this.admin.addAsset(id, { ...v, url: v.url.trim() }).subscribe({
      next: (a) => {
        this.assets.update((list) => [...list, a]);
        this.assetForm.reset({ assetType: 'FEATURE', url: '', quality: '', label: '' });
        this.toast.success('Video source added');
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }

  protected async removeAsset(a: VideoAsset): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Remove video source?', message: a.url, confirmLabel: 'Remove', danger: true });
    if (!ok) return;
    this.admin.removeAsset(this.movieId()!, a.id).subscribe({
      next: () => {
        this.assets.update((list) => list.filter((x) => x.id !== a.id));
        this.toast.success('Video source removed');
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }

  protected async delete(): Promise<void> {
    const id = this.movieId();
    if (!id) return;
    const ok = await this.confirm.ask({
      title: `Delete “${this.form.controls.title.value}”?`,
      message: 'This permanently removes the movie and all related user data. This cannot be undone.',
      confirmLabel: 'Delete movie',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteMovie(id).subscribe({
      next: () => {
        this.movies.invalidateGenres();
        this.toast.success('Movie deleted');
        void this.router.navigate(['/admin/movies']);
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }
}
