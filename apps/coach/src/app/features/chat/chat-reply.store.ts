import { Injectable, computed, inject, signal } from '@angular/core';
import { ConversationStore } from './conversation.store';
import { Message } from './models/chat';

@Injectable()
export class ChatReplyStore {
  private readonly conversation = inject(ConversationStore);
  private readonly targetId = signal<string | null>(null);

  readonly replyingTo = computed(() => {
    const id = this.targetId();
    return id === null
      ? null
      : (this.conversation.messages().find((message) => message.id === id) ?? null);
  });

  start(message: Message): void {
    this.targetId.set(message.id);
  }

  cancel(): void {
    this.targetId.set(null);
  }

  take(): string | null {
    const id = this.replyingTo()?.id ?? null;
    this.targetId.set(null);
    return id;
  }

  restore(messageId: string | null): void {
    if (messageId !== null && this.targetId() === null) {
      this.targetId.set(messageId);
    }
  }
}
