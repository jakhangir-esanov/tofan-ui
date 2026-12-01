import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ChatReplyStore } from './chat-reply.store';
import { ConversationStore } from './conversation.store';
import { Message } from './models/chat';

const message = (id: string): Message => ({
  id,
  conversationId: 'c1',
  senderUserId: 'them',
  kind: 'text',
  text: id,
  attachments: [],
  sentOn: new Date('2026-12-01T09:00:00Z'),
  editedOn: null,
  replyTo: null,
});

describe('ChatReplyStore', () => {
  const conversation = { messages: signal<readonly Message[]>([]) };
  let store: ChatReplyStore;

  beforeEach(() => {
    conversation.messages.set([message('m1'), message('m2')]);
    TestBed.configureTestingModule({
      providers: [ChatReplyStore, { provide: ConversationStore, useValue: conversation }],
    });
    store = TestBed.inject(ChatReplyStore);
  });

  it('should hand the reply over once and then forget it', () => {
    store.start(message('m1'));

    expect(store.replyingTo()?.id).toBe('m1');
    expect(store.take()).toBe('m1');
    expect(store.take()).toBeNull();
    expect(store.replyingTo()).toBeNull();
  });

  it('should show the latest text of the quoted message', () => {
    store.start(message('m1'));

    conversation.messages.set([{ ...message('m1'), text: 'edited' }]);

    expect(store.replyingTo()?.text).toBe('edited');
  });

  it('should drop the reply when the quoted message is deleted', () => {
    store.start(message('m1'));

    conversation.messages.set([message('m2')]);

    expect(store.replyingTo()).toBeNull();
    expect(store.take()).toBeNull();
  });

  it('should restore a failed reply unless another one was chosen meanwhile', () => {
    store.restore('m1');
    expect(store.replyingTo()?.id).toBe('m1');

    store.start(message('m2'));
    store.restore('m1');
    expect(store.replyingTo()?.id).toBe('m2');

    store.cancel();
    store.restore(null);
    expect(store.replyingTo()).toBeNull();
  });
});
