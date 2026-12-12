import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  afterRenderEffect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AiStatus, ChatMessage, ChatMode, ChatSession, RetrievalTrace } from '../core/models';
import { AiService } from '../core/services/catalog.services';
import { ConfirmService, ToastService, errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { RuntimePipe, TimeAgoPipe } from '../shared/pipes';

interface UiMessage extends ChatMessage {
  trace?: RetrievalTrace;
  pending?: boolean;
}

export const SUGGESTIONS = [
  'Recommend a movie similar to Interstellar',
  'Find movies about revenge',
  'Suggest an emotional movie with a happy ending',
  'Recommend an action movie under two hours',
  'Find movies with a strong female protagonist',
  'Suggest a movie for a science-fiction fan',
];

@Component({
  selector: 'app-assistant-page',
  imports: [FormsModule, RouterLink, IconComponent, RuntimePipe, TimeAgoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './assistant.page.html',
  styleUrl: './assistant.page.scss',
})
export class AssistantPage implements OnInit {
  private readonly ai = inject(AiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  /** Optional ?q= to ask immediately (e.g. from the search page). */
  readonly q = input<string | undefined>();

  protected readonly suggestions = SUGGESTIONS;
  protected readonly status = signal<AiStatus | null>(null);
  protected readonly sessions = signal<ChatSession[]>([]);
  protected readonly activeSession = signal<number | null>(null);
  protected readonly messages = signal<UiMessage[]>([]);
  protected readonly draft = signal('');
  protected readonly sending = signal(false);
  protected readonly loadingSession = signal(false);
  protected readonly sidebarOpen = signal(false);
  protected readonly openTrace = signal<number | null>(null);

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly inputEl = viewChild<ElementRef<HTMLTextAreaElement>>('input');

  constructor() {
    afterRenderEffect(() => {
      this.messages();
      const el = this.scroller()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  ngOnInit(): void {
    this.ai.status().subscribe({ next: (s) => this.status.set(s), error: () => this.status.set(null) });
    this.refreshSessions();
    const initial = this.q()?.trim();
    if (initial) this.send(initial);
  }

  protected refreshSessions(): void {
    this.ai.sessions().subscribe({ next: (s) => this.sessions.set(s), error: () => undefined });
  }

  protected newChat(): void {
    this.activeSession.set(null);
    this.messages.set([]);
    this.sidebarOpen.set(false);
    setTimeout(() => this.inputEl()?.nativeElement.focus());
  }

  protected openSession(id: number): void {
    if (this.activeSession() === id) return;
    this.activeSession.set(id);
    this.loadingSession.set(true);
    this.sidebarOpen.set(false);
    this.ai.messages(id).subscribe({
      next: (msgs) => {
        this.messages.set(msgs);
        this.loadingSession.set(false);
      },
      error: (e) => {
        this.loadingSession.set(false);
        this.toast.error(errorMessage(e));
      },
    });
  }

  protected async deleteSession(session: ChatSession, event: Event): Promise<void> {
    event.stopPropagation();
    const ok = await this.confirm.ask({
      title: 'Delete conversation?',
      message: `“${session.title}” and all of its messages will be permanently deleted.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    this.ai.deleteSession(session.id).subscribe({
      next: () => {
        this.sessions.update((list) => list.filter((s) => s.id !== session.id));
        if (this.activeSession() === session.id) this.newChat();
        this.toast.success('Conversation deleted');
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  protected send(text = this.draft()): void {
    const message = text.trim();
    if (!message || this.sending()) return;
    this.sending.set(true);
    this.draft.set('');
    const now = new Date().toISOString();
    const tempId = -Date.now();
    this.messages.update((list) => [
      ...list,
      { id: tempId, role: 'USER', content: message, references: [], createdAt: now },
      { id: tempId - 1, role: 'ASSISTANT', content: '', references: [], createdAt: now, pending: true },
    ]);

    this.ai.chat(message, this.activeSession()).subscribe({
      next: (res) => {
        this.messages.update((list) => [
          ...list.filter((m) => m.id !== tempId && m.id !== tempId - 1),
          res.userMessage,
          { ...res.reply, trace: res.retrieval },
        ]);
        this.activeSession.set(res.sessionId);
        this.sending.set(false);
        this.refreshSessions();
      },
      error: (e) => {
        this.messages.update((list) => list.filter((m) => m.id !== tempId - 1));
        this.sending.set(false);
        this.draft.set(message);
        this.toast.error(errorMessage(e, 'The assistant could not answer. Please try again.'));
      },
    });
  }

  protected modeLabel(mode?: ChatMode): string {
    switch (mode) {
      case 'LLM':
        return `AI · ${this.status()?.llmModel ?? 'LLM'}`;
      case 'LLM_ERROR_FALLBACK':
        return 'AI unavailable · catalogue search';
      case 'DEMO_FALLBACK':
        return 'Demo mode · local catalogue search (no LLM)';
      default:
        return '';
    }
  }

  protected toggleTrace(id: number): void {
    this.openTrace.set(this.openTrace() === id ? null : id);
  }
}
