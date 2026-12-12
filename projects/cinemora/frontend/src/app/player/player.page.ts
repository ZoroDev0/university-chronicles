import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  inject,
  input,
  signal,
  viewChild,
  OnInit,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { PlaybackInfo } from '../core/models';
import { StreamingService } from '../core/services/catalog.services';
import { HistoryService } from '../core/services/history.service';
import { errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';
import { PlaybackProgressEvent, VideoPlayerComponent } from './video-player.component';

type PlayerMode = 'movie' | 'trailer' | 'episode';

/** Full-screen watch page for movies, trailers and episodes. */
@Component({
  selector: 'app-player-page',
  imports: [VideoPlayerComponent, LoadingSpinnerComponent, ErrorStateComponent, IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stage">
      @if (playback(); as info) {
        <app-video-player #player [playback]="info" (progress)="onProgress($event)" (ended)="onEnded()" (back)="goBack()" />
        @if (finished()) {
          <div class="end">
            <h2>Thanks for watching</h2>
            <p class="muted">{{ info.title }}</p>
            <div class="actions">
              @if (info.movieId) {
                <a class="btn btn-light" [routerLink]="['/movie', info.movieId]"><app-icon name="info" /> Details &amp; similar titles</a>
              }
              <a class="btn btn-ghost" routerLink="/"><app-icon name="grid" /> Browse</a>
            </div>
          </div>
        }
      } @else if (error()) {
        <div class="center">
          <app-error-state title="Playback unavailable" [message]="error()!" (retry)="load()" />
          <button type="button" class="btn btn-ghost" (click)="goBack()"><app-icon name="arrow-left" /> Go back</button>
        </div>
      } @else {
        <app-loading-spinner label="Preparing your stream…" />
      }
    </div>
  `,
  styles: `
    .stage { position: fixed; inset: 0; background: #000; z-index: 200; }
    app-video-player { width: 100%; height: 100%; }
    .center { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; }
    app-loading-spinner { display: grid; place-items: center; height: 100%; }
    .end { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
      background: radial-gradient(circle, rgba(0,0,0,.6), rgba(0,0,0,.92)); animation: fade-up .5s var(--ease); }
    .end h2 { font-size: 2rem; margin: 0; }
    .end .actions { display: flex; gap: 12px; margin-top: 22px; flex-wrap: wrap; justify-content: center; }
  `,
})
export class PlayerPage implements OnInit {
  private readonly streaming = inject(StreamingService);
  private readonly history = inject(HistoryService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  /** Route params bound via withComponentInputBinding. */
  readonly id = input.required<string>();
  readonly mode = input<PlayerMode>('movie');

  protected readonly playback = signal<PlaybackInfo | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly finished = signal(false);
  private readonly player = viewChild<VideoPlayerComponent>('player');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.flushOnExit());
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set(null);
    this.playback.set(null);
    const id = Number(this.id());
    const request: Observable<PlaybackInfo> =
      this.mode() === 'trailer' ? this.streaming.trailer(id)
        : this.mode() === 'episode' ? this.streaming.episode(id)
          : this.streaming.movie(id);
    request.subscribe({
      next: (info) => this.playback.set(info),
      error: (e) => this.error.set(errorMessage(e, 'This title cannot be played right now.')),
    });
  }

  protected onProgress(e: PlaybackProgressEvent): void {
    const info = this.playback();
    if (!info?.trackProgress || !info.movieId) return;
    this.history.saveProgress(info.movieId, e.position, e.duration, e.completed).subscribe({ error: () => undefined });
  }

  protected onEnded(): void {
    this.finished.set(true);
  }

  protected goBack(): void {
    if (window.history.length > 1) this.location.back();
    else void this.router.navigate(['/']);
  }

  /** Saves the final position if the tab is closed or reloaded mid-playback. */
  @HostListener('window:pagehide')
  flushOnExit(): void {
    const info = this.playback();
    const snap = this.player()?.snapshot();
    if (!info?.trackProgress || !info.movieId || !snap || snap.position < 1 || !snap.duration) return;
    this.history.saveProgressOnExit(this.auth.token(), info.movieId, snap.position, snap.duration);
  }
}
