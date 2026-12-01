import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NotificationService } from '@core/feedback/notification.service';
import { ConversationStore } from './conversation.store';
import { Message } from './models/chat';
import { isAlreadyDeleted } from './models/chat-deletion';
import { canSaveEdit } from './models/chat-edit';
import { ChatHub } from './services/chat-hub.service';
import { ChatService } from './services/chat.service';

@Injectable()
export class ChatEditStore {
  private readonly conversation = inject(ConversationStore);
  private readonly service = inject(ChatService);
  private readonly notifications = inject(NotificationService);
  private readonly targetId = signal<string | null>(null);

  readonly saving = signal(false);
  readonly editing = computed(() => {
    const id = this.targetId();
    return id === null
      ? null
      : (this.conversation.messages().find((message) => message.id === id) ?? null);
  });

  constructor() {
    inject(ChatHub)
      .edits.pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((edit) => this.conversation.edited(edit));
  }

  start(message: Message): void {
    this.targetId.set(message.id);
  }

  cancel(): void {
    this.targetId.set(null);
  }

  canSave(text: string): boolean {
    const message = this.editing();
    return message !== null && !this.saving() && canSaveEdit(message, text);
  }

  async save(text: string): Promise<boolean> {
    const message = this.editing();
    const conversationId = this.conversation.conversationId();
    if (message === null || conversationId === null || !this.canSave(text)) {
      return false;
    }
    const next = text.trim();
    if (next === message.text) {
      this.cancel();
      return true;
    }
    this.saving.set(true);
    try {
      const edit = await this.service.edit(conversationId, message.id, next);
      if (edit !== null) {
        this.conversation.edited(edit);
      }
      this.cancel();
      return true;
    } catch (error) {
      return this.failed(message.id, error);
    } finally {
      this.saving.set(false);
    }
  }

  private failed(messageId: string, error: unknown): boolean {
    this.conversation.refused(error);
    this.notifications.error(error);
    if (!isAlreadyDeleted(error)) {
      return false;
    }
    this.conversation.forget(messageId);
    this.cancel();
    return true;
  }
}
