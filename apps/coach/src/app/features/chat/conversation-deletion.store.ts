import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NotificationService } from '@core/feedback/notification.service';
import { ConversationStore } from './conversation.store';
import { ConversationDeletion, isConversationGone } from './models/chat-deletion';
import { ChatHub } from './services/chat-hub.service';
import { ChatService } from './services/chat.service';

export const CHAT_LIST_URL = '/chat';

@Injectable()
export class ConversationDeletionStore {
  private readonly conversation = inject(ConversationStore);
  private readonly service = inject(ChatService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  readonly deleting = signal(false);

  constructor() {
    inject(ChatHub)
      .conversationDeletions.pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((deletion) => this.deletedElsewhere(deletion));
  }

  async delete(forEveryone: boolean): Promise<void> {
    const conversationId = this.conversation.conversationId();
    if (conversationId === null || this.deleting()) {
      return;
    }
    this.deleting.set(true);
    try {
      await this.service.deleteConversation(conversationId, forEveryone);
      this.leave();
    } catch (error) {
      this.failed(error);
    } finally {
      this.deleting.set(false);
    }
  }

  private failed(error: unknown): void {
    if (isConversationGone(error)) {
      this.leave();
      return;
    }
    this.notifications.error(error);
  }

  private deletedElsewhere(deletion: ConversationDeletion): void {
    if (deletion.conversationId !== this.conversation.conversationId()) {
      return;
    }
    this.conversation.clear();
    if (deletion.forEveryone) {
      this.leave();
    }
  }

  private leave(): void {
    this.conversation.clear();
    void this.router.navigateByUrl(CHAT_LIST_URL);
  }
}
