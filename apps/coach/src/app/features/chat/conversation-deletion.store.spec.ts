import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { NotificationService } from '@core/feedback/notification.service';
import { NotFoundError } from '@shared/models/errors/not-found.error';
import { ServiceUnavailableError } from '@shared/models/errors/service-unavailable.error';
import { CHAT_LIST_URL, ConversationDeletionStore } from './conversation-deletion.store';
import { ConversationStore } from './conversation.store';
import { ConversationDeletion } from './models/chat-deletion';
import { ChatHub } from './services/chat-hub.service';
import { ChatService } from './services/chat.service';

function createConversation() {
  return { conversationId: signal<string | null>('c1'), clear: vi.fn() };
}

describe('ConversationDeletionStore', () => {
  const service = { deleteConversation: vi.fn() };
  const notifications = { error: vi.fn() };
  const router = { navigateByUrl: vi.fn() };
  const hub = { conversationDeletions: new Subject<ConversationDeletion>() };
  let conversation: ReturnType<typeof createConversation>;
  let store: ConversationDeletionStore;

  beforeEach(() => {
    vi.resetAllMocks();
    router.navigateByUrl.mockResolvedValue(true);
    conversation = createConversation();
    TestBed.configureTestingModule({
      providers: [
        ConversationDeletionStore,
        { provide: ConversationStore, useValue: conversation },
        { provide: ChatService, useValue: service },
        { provide: ChatHub, useValue: hub },
        { provide: NotificationService, useValue: notifications },
        { provide: Router, useValue: router },
      ],
    });
    store = TestBed.inject(ConversationDeletionStore);
  });

  it('should delete with the chosen option, clear the chat and go back to the list', async () => {
    service.deleteConversation.mockResolvedValue(undefined);

    await store.delete(true);

    expect(service.deleteConversation).toHaveBeenCalledWith('c1', true);
    expect(conversation.clear).toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith(CHAT_LIST_URL);
    expect(store.deleting()).toBe(false);
  });

  it('should ignore a second request while one is running', async () => {
    let finish: () => void = () => undefined;
    service.deleteConversation.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));

    const first = store.delete(false);
    await store.delete(false);
    finish();
    await first;

    expect(service.deleteConversation).toHaveBeenCalledTimes(1);
  });

  it('should leave quietly when the conversation is already gone', async () => {
    service.deleteConversation.mockRejectedValue(
      new NotFoundError('gone', 'Chat.ConversationNotFound'),
    );

    await store.delete(false);

    expect(router.navigateByUrl).toHaveBeenCalledWith(CHAT_LIST_URL);
    expect(notifications.error).not.toHaveBeenCalled();
  });

  it('should stay and show the error when deleting fails for another reason', async () => {
    const failure = new ServiceUnavailableError();
    service.deleteConversation.mockRejectedValue(failure);

    await store.delete(true);

    expect(notifications.error).toHaveBeenCalledWith(failure);
    expect(conversation.clear).not.toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('should clear the chat when it is deleted only for the coach on another device', () => {
    hub.conversationDeletions.next({ conversationId: 'other', forEveryone: true });
    hub.conversationDeletions.next({ conversationId: 'c1', forEveryone: false });

    expect(conversation.clear).toHaveBeenCalledTimes(1);
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('should close the chat when it is deleted for everyone elsewhere', () => {
    hub.conversationDeletions.next({ conversationId: 'c1', forEveryone: true });

    expect(conversation.clear).toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith(CHAT_LIST_URL);
  });
});
