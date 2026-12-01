import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { NotificationService } from '@core/feedback/notification.service';
import { NotFoundError } from '@shared/models/errors/not-found.error';
import { ServiceUnavailableError } from '@shared/models/errors/service-unavailable.error';
import { ChatEditStore } from './chat-edit.store';
import { ConversationStore } from './conversation.store';
import { Message } from './models/chat';
import { MessageKind } from './models/chat-attachment';
import { MessageEdit } from './models/chat-edit';
import { ChatHub } from './services/chat-hub.service';
import { ChatService } from './services/chat.service';

const message = (id: string, kind: MessageKind = 'text', text = 'salom'): Message => ({
  id,
  conversationId: 'c1',
  senderUserId: 'coach',
  kind,
  text,
  attachments: [],
  sentOn: new Date('2026-12-01T09:00:00Z'),
  editedOn: null,
  replyTo: null,
});

const edit = (text: string): MessageEdit => ({
  conversationId: 'c1',
  messageId: 'm1',
  text,
  editedOn: new Date('2026-12-01T10:00:00Z'),
  lastMessageText: text,
});

function createConversation() {
  return {
    conversationId: signal<string | null>('c1'),
    messages: signal<readonly Message[]>([message('m1'), message('m2', 'image', '')]),
    edited: vi.fn(),
    forget: vi.fn(),
    refused: vi.fn(),
  };
}

describe('ChatEditStore', () => {
  const service = { edit: vi.fn() };
  const notifications = { error: vi.fn() };
  const hub = { edits: new Subject<MessageEdit>() };
  let conversation: ReturnType<typeof createConversation>;
  let store: ChatEditStore;

  beforeEach(() => {
    vi.resetAllMocks();
    conversation = createConversation();
    TestBed.configureTestingModule({
      providers: [
        ChatEditStore,
        { provide: ConversationStore, useValue: conversation },
        { provide: ChatService, useValue: service },
        { provide: ChatHub, useValue: hub },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    store = TestBed.inject(ChatEditStore);
  });

  it('should save the trimmed text and apply the edit when the coach saves', async () => {
    service.edit.mockResolvedValue(edit('salom!'));
    store.start(message('m1'));

    expect(await store.save('  salom! ')).toBe(true);

    expect(service.edit).toHaveBeenCalledWith('c1', 'm1', 'salom!');
    expect(conversation.edited).toHaveBeenCalledWith(edit('salom!'));
    expect(store.editing()).toBeNull();
    expect(store.saving()).toBe(false);
  });

  it('should finish without a request when the text did not change', async () => {
    store.start(message('m1'));

    expect(await store.save('salom ')).toBe(true);

    expect(service.edit).not.toHaveBeenCalled();
    expect(store.editing()).toBeNull();
  });

  it('should refuse an empty text message but clear the caption of an image', async () => {
    service.edit.mockResolvedValue(edit(''));
    store.start(message('m1'));
    expect(store.canSave(' ')).toBe(false);
    expect(await store.save(' ')).toBe(false);

    store.start(message('m2', 'image', ''));
    conversation.messages.set([message('m2', 'image', 'Mana')]);

    expect(await store.save('')).toBe(true);
    expect(service.edit).toHaveBeenCalledWith('c1', 'm2', '');
  });

  it('should keep editing and show the error when saving fails', async () => {
    const failure = new ServiceUnavailableError();
    service.edit.mockRejectedValue(failure);
    store.start(message('m1'));

    expect(await store.save('new')).toBe(false);

    expect(notifications.error).toHaveBeenCalledWith(failure);
    expect(conversation.refused).toHaveBeenCalledWith(failure);
    expect(store.editing()?.id).toBe('m1');
  });

  it('should forget the message and stop editing when it was deleted meanwhile', async () => {
    service.edit.mockRejectedValue(new NotFoundError('gone', 'Chat.MessageNotFound'));
    store.start(message('m1'));

    expect(await store.save('new')).toBe(true);

    expect(conversation.forget).toHaveBeenCalledWith('m1');
    expect(store.editing()).toBeNull();
  });

  it('should stop editing when the message disappears from the conversation', () => {
    store.start(message('m1'));

    conversation.messages.set([message('m2')]);

    expect(store.editing()).toBeNull();
  });

  it('should pass edits from the hub to the conversation', () => {
    hub.edits.next(edit('remote'));

    expect(conversation.edited).toHaveBeenCalledWith(edit('remote'));
  });
});
