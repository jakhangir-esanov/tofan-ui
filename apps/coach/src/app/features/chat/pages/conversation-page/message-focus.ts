import { DestroyRef, afterRenderEffect, computed, inject, signal, untracked } from '@angular/core';
import { NotificationService } from '@core/feedback/notification.service';
import { RevealableHistory, revealMessage } from '../../message-reveal';

export const FOCUS_MS = 1600;
const MESSAGE_ATTRIBUTE = 'data-message';

interface FocusTarget {
  readonly messageId: string;
}

export type ScrollerLookup = () => HTMLElement | undefined;

export class MessageFocus {
  private readonly notifications = inject(NotificationService);
  private readonly history: RevealableHistory;
  private readonly scroller: ScrollerLookup;
  private readonly target = signal<FocusTarget | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly focused = computed(() => this.target()?.messageId ?? null);

  constructor(history: RevealableHistory, scroller: ScrollerLookup) {
    this.history = history;
    this.scroller = scroller;
    afterRenderEffect(() => {
      const target = this.target();
      if (target !== null) {
        untracked(() => this.scrollTo(target.messageId));
      }
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  async open(messageId: string): Promise<void> {
    if (!(await revealMessage(this.history, messageId))) {
      this.notifications.info('coachApp.conversation.replyMissing');
      return;
    }
    this.stop();
    this.target.set({ messageId });
    this.timer = setTimeout(() => {
      this.timer = null;
      this.target.set(null);
    }, FOCUS_MS);
  }

  private scrollTo(messageId: string): void {
    const entries = this.scroller()?.querySelectorAll<HTMLElement>(`[${MESSAGE_ATTRIBUTE}]`);
    const entry = Array.from(entries ?? []).find(
      (item) => item.getAttribute(MESSAGE_ATTRIBUTE) === messageId,
    );
    entry?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  private stop(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
