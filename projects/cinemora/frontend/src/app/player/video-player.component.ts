import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type Hls from 'hls.js';
import { PlaybackInfo, PlaybackSource } from '../core/models';
import { IconComponent } from '../shared/icon.component';
import { ClockPipe } from '../shared/pipes';

export interface PlaybackProgressEvent {
  position: number;
  duration: number;
  completed: boolean;
}

const VOLUME_KEY = 'cinemora.volume';
const REPORT_EVERY_SECONDS = 10;

/**
 * Reusable player: HLS via hls.js (lazy-loaded) with native HLS on Safari and progressive MP4 fallback.
 * If a source fails it automatically tries the next authorised source.
 */
@Component({
  selector: 'app-video-player',
  imports: [IconComponent, ClockPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './video-player.component.html',
  styleUrl: './video-player.component.scss',
  host: { '(keydown)': 'onKey($event)' },
})
export class VideoPlayerComponent {
  readonly playback = input.required<PlaybackInfo>();
  readonly autoplay = input(true);
  readonly showBack = input(true);

  readonly progress = output<PlaybackProgressEvent>();
  readonly ended = output<void>();
  readonly back = output<void>();

  private readonly container = viewChild.required<ElementRef<HTMLDivElement>>('container');
  private readonly videoRef = viewChild.required<ElementRef<HTMLVideoElement>>('video');

  protected readonly playing = signal(false);
  protected readonly waiting = signal(true);
  protected readonly currentTime = signal(0);
  protected readonly duration = signal(0);
  protected readonly bufferedEnd = signal(0);
  protected readonly volume = signal(1);
  protected readonly muted = signal(false);
  protected readonly fullscreen = signal(false);
  protected readonly controlsVisible = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly sourceIndex = signal(0);
  protected readonly levels = signal<{ index: number; label: string }[]>([]);
  protected readonly currentLevel = signal(-1);
  protected readonly resumedFrom = signal<number | null>(null);
  protected readonly needsTap = signal(false);
  protected readonly hoverTime = signal<{ x: number; time: number } | null>(null);

  protected readonly playedPercent = computed(() => (this.duration() ? (this.currentTime() / this.duration()) * 100 : 0));
  protected readonly bufferedPercent = computed(() => (this.duration() ? (this.bufferedEnd() / this.duration()) * 100 : 0));
  protected readonly currentSource = computed<PlaybackSource | null>(() => this.playback().sources[this.sourceIndex()] ?? null);

  private hls: Hls | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private lastReported = 0;
  private resumeApplied = false;
  private mediaRecoveryTried = false;
  private loadToken = 0;

  constructor() {
    const saved = Number(localStorage.getItem(VOLUME_KEY));
    if (!Number.isNaN(saved) && localStorage.getItem(VOLUME_KEY) !== null) this.volume.set(Math.min(1, Math.max(0, saved)));

    effect(() => {
      const info = this.playback();
      untracked(() => {
        this.resumeApplied = false;
        this.lastReported = 0;
        this.sourceIndex.set(0);
        void this.load(info, 0);
      });
    });

    inject(DestroyRef).onDestroy(() => {
      this.report(false);
      this.destroyHls();
      if (this.hideTimer) clearTimeout(this.hideTimer);
    });
  }

  /** Current position, used by the page to save progress when the tab closes. */
  snapshot(): { position: number; duration: number } {
    const v = this.videoRef().nativeElement;
    return { position: v.currentTime || 0, duration: Number.isFinite(v.duration) ? v.duration : 0 };
  }

  // Loading ---------------------------------------------------------------------------------------------

  private async load(info: PlaybackInfo, index: number): Promise<void> {
    const token = ++this.loadToken;
    const source = info.sources[index];
    const video = this.videoRef().nativeElement;
    this.destroyHls();
    this.error.set(null);
    this.waiting.set(true);
    this.levels.set([]);
    this.currentLevel.set(-1);
    this.mediaRecoveryTried = false;
    video.volume = this.volume();
    video.muted = this.muted();

    if (!source) {
      this.error.set('No playable source is available for this title.');
      this.waiting.set(false);
      return;
    }

    if (source.format === 'HLS') {
      const { default: HlsCtor } = await import('hls.js');
      if (token !== this.loadToken) return; // a newer load started meanwhile
      if (HlsCtor.isSupported()) {
        const hls = new HlsCtor({ enableWorker: true, capLevelToPlayerSize: true, startLevel: -1 });
        this.hls = hls;
        hls.on(HlsCtor.Events.MANIFEST_PARSED, (_e, data) => {
          const levels = data.levels
            .map((l, i) => ({ index: i, label: l.height ? `${l.height}p` : `${Math.round((l.bitrate || 0) / 1000)} kbps` }))
            .sort((a, b) => b.index - a.index);
          this.levels.set(levels.length > 1 ? levels : []);
          this.startPlayback();
        });
        hls.on(HlsCtor.Events.ERROR, (_e, data) => {
          if (!data.fatal) return;
          if (data.type === HlsCtor.ErrorTypes.MEDIA_ERROR && !this.mediaRecoveryTried) {
            this.mediaRecoveryTried = true;
            hls.recoverMediaError();
            return;
          }
          this.failover(`Stream error (${data.details})`);
        });
        hls.loadSource(source.url);
        hls.attachMedia(video);
        return;
      }
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = source.url; // Safari / iOS native HLS
        this.startPlayback();
        return;
      }
      this.failover('This browser cannot play HLS streams');
      return;
    }

    video.src = source.url;
    video.load();
    this.startPlayback();
  }

  private startPlayback(): void {
    if (!this.autoplay()) {
      this.waiting.set(false);
      return;
    }
    const video = this.videoRef().nativeElement;
    video.play().then(
      () => this.needsTap.set(false),
      () => {
        // Autoplay with sound was blocked by the browser: wait for a user gesture.
        this.needsTap.set(true);
        this.waiting.set(false);
      },
    );
  }

  private failover(reason: string): void {
    const next = this.sourceIndex() + 1;
    const sources = this.playback().sources;
    if (next < sources.length) {
      const position = this.videoRef().nativeElement.currentTime;
      this.sourceIndex.set(next);
      if (position > 0) {
        this.resumeApplied = false;
        this.playbackResumeOverride = position;
      }
      void this.load(this.playback(), next);
    } else {
      this.destroyHls();
      this.waiting.set(false);
      this.error.set(`${reason}. Playback could not start.`);
    }
  }

  private playbackResumeOverride: number | null = null;

  private destroyHls(): void {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  }

  protected retry(): void {
    this.sourceIndex.set(0);
    void this.load(this.playback(), 0);
  }

  // Media events ------------------------------------------------------------------------------------------

  protected onLoadedMetadata(): void {
    const video = this.videoRef().nativeElement;
    this.duration.set(Number.isFinite(video.duration) ? video.duration : 0);
    if (this.resumeApplied) return;
    this.resumeApplied = true;
    const target = this.playbackResumeOverride ?? this.playback().resumePositionSeconds;
    this.playbackResumeOverride = null;
    if (target > 5 && (!video.duration || target < video.duration - 10)) {
      video.currentTime = target;
      this.resumedFrom.set(target);
      setTimeout(() => this.resumedFrom.set(null), 4000);
    }
  }

  protected onTimeUpdate(): void {
    const video = this.videoRef().nativeElement;
    this.currentTime.set(video.currentTime);
    if (video.buffered.length) this.bufferedEnd.set(video.buffered.end(video.buffered.length - 1));
    if (Math.abs(video.currentTime - this.lastReported) >= REPORT_EVERY_SECONDS) {
      this.report(false);
    }
  }

  protected onPlay(): void {
    this.playing.set(true);
    this.needsTap.set(false);
    this.scheduleHide();
  }

  protected onPause(): void {
    this.playing.set(false);
    this.controlsVisible.set(true);
    this.report(false);
  }

  protected onEnded(): void {
    this.playing.set(false);
    this.controlsVisible.set(true);
    this.report(true);
    this.ended.emit();
  }

  protected onVideoError(): void {
    // hls.js reports its own errors; this handles progressive/native sources.
    if (!this.hls) this.failover('The video file could not be loaded');
  }

  private report(completed: boolean): void {
    let video: HTMLVideoElement;
    try {
      video = this.videoRef().nativeElement;
    } catch {
      return; // view already torn down
    }
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    if (!duration || (video.currentTime < 1 && !completed)) return;
    this.lastReported = video.currentTime;
    this.progress.emit({ position: completed ? duration : video.currentTime, duration, completed });
  }

  // Controls ------------------------------------------------------------------------------------------------

  protected togglePlay(): void {
    const video = this.videoRef().nativeElement;
    if (this.error()) return;
    if (video.paused || video.ended) {
      void video.play().catch(() => this.needsTap.set(true));
    } else {
      video.pause();
    }
  }

  protected seekBy(seconds: number): void {
    const video = this.videoRef().nativeElement;
    video.currentTime = Math.min(Math.max(0, video.currentTime + seconds), this.duration() || video.currentTime + seconds);
    this.showControls();
  }

  protected seekTo(value: string | number): void {
    const video = this.videoRef().nativeElement;
    video.currentTime = Number(value);
    this.currentTime.set(Number(value));
  }

  protected onSeekHover(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    this.hoverTime.set({ x: ratio * 100, time: ratio * this.duration() });
  }

  protected setVolume(value: string | number): void {
    const v = Math.min(1, Math.max(0, Number(value)));
    const video = this.videoRef().nativeElement;
    video.volume = v;
    video.muted = v === 0;
    this.volume.set(v);
    this.muted.set(v === 0);
    localStorage.setItem(VOLUME_KEY, String(v));
  }

  protected toggleMute(): void {
    const video = this.videoRef().nativeElement;
    video.muted = !video.muted;
    this.muted.set(video.muted);
    if (!video.muted && video.volume === 0) this.setVolume(0.6);
  }

  protected setLevel(value: string): void {
    const level = Number(value);
    this.currentLevel.set(level);
    if (this.hls) this.hls.currentLevel = level;
  }

  protected async toggleFullscreen(): Promise<void> {
    const el = this.container().nativeElement;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // Fullscreen can be refused (e.g. inside an iframe); the player keeps working.
    }
  }

  protected onFullscreenChange(): void {
    this.fullscreen.set(document.fullscreenElement === this.container().nativeElement);
  }

  protected showControls(): void {
    this.controlsVisible.set(true);
    this.scheduleHide();
  }

  private scheduleHide(): void {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => {
      if (this.playing()) this.controlsVisible.set(false);
    }, 3000);
  }

  protected onKey(event: KeyboardEvent): void {
    const tag = (event.target as HTMLElement).tagName;
    if (tag === 'SELECT' || (tag === 'INPUT' && (event.target as HTMLInputElement).type !== 'range')) return;
    const handled = ((): boolean => {
      switch (event.key) {
        case ' ':
        case 'k':
          this.togglePlay();
          return true;
        case 'ArrowRight':
        case 'l':
          this.seekBy(10);
          return true;
        case 'ArrowLeft':
        case 'j':
          this.seekBy(-10);
          return true;
        case 'ArrowUp':
          this.setVolume(this.volume() + 0.1);
          return true;
        case 'ArrowDown':
          this.setVolume(this.volume() - 0.1);
          return true;
        case 'f':
          void this.toggleFullscreen();
          return true;
        case 'm':
          this.toggleMute();
          return true;
        default:
          return false;
      }
    })();
    if (handled) {
      event.preventDefault();
      this.showControls();
    }
  }
}
