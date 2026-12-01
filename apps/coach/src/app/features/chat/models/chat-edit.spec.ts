import { Conversation, Message } from './chat';
import { MessageKind } from './chat-attachment';
import { MessageEdit, applyListEdit, applyMessageEdit, canEdit, canSaveEdit } from './chat-edit';

const message = (id: string, kind: MessageKind = 'text', sender = 'coach'): Message => ({
  id,
  conversationId: 'c1',
  senderUserId: sender,
  kind,
  text: id,
  attachments: [],
  sentOn: new Date('2026-12-01T09:00:00Z'),
  editedOn: null,
  replyTo: null,
});

const conversation = (id: string): Conversation => ({
  id,
  otherUserId: 'them',
  name: 'Aziz',
  photoUrl: null,
  online: false,
  lastSeen: null,
  otherReadUpTo: null,
  lastMessageSenderId: null,
  lastMessageKind: 'text',
  lastMessageText: 'old',
  lastMessageOn: new Date('2026-12-01T09:00:00Z'),
  unreadCount: 0,
  canWrite: true,
});

const edit: MessageEdit = {
  conversationId: 'c1',
  messageId: 'm1',
  text: 'new',
  editedOn: new Date('2026-12-01T10:00:00Z'),
  lastMessageText: 'new',
};

describe('chat edit rules', () => {
  it('should allow editing own text, image and file messages of a writable conversation', () => {
    expect(canEdit(message('m1', 'text'), 'them', true)).toBe(true);
    expect(canEdit(message('m1', 'image'), 'them', true)).toBe(true);
    expect(canEdit(message('m1', 'file'), 'them', true)).toBe(true);
  });

  it('should refuse voice, video notes, messages of the athlete and read-only conversations', () => {
    expect(canEdit(message('m1', 'voice'), 'them', true)).toBe(false);
    expect(canEdit(message('m1', 'videoNote'), 'them', true)).toBe(false);
    expect(canEdit(message('m1', 'text', 'them'), 'them', true)).toBe(false);
    expect(canEdit(message('m1', 'text'), 'them', false)).toBe(false);
    expect(canEdit(message('m1', 'text'), '', true)).toBe(false);
  });

  it('should keep a text message from being emptied but let a caption be cleared', () => {
    expect(canSaveEdit(message('m1', 'text'), '  ')).toBe(false);
    expect(canSaveEdit(message('m1', 'text'), 'ok')).toBe(true);
    expect(canSaveEdit(message('m1', 'image'), '')).toBe(true);
    expect(canSaveEdit(message('m1', 'file'), '')).toBe(true);
  });

  it('should replace the text and edit time and update the replies that quote the message', () => {
    const reply = {
      ...message('m2', 'text', 'them'),
      replyTo: {
        messageId: 'm1',
        senderUserId: 'coach',
        kind: 'text' as const,
        text: 'm1',
        fileName: null,
      },
    };
    const untouched = message('m3');

    const [replied, edited, other] = applyMessageEdit([reply, message('m1'), untouched], edit);

    expect(edited).toEqual(expect.objectContaining({ text: 'new', editedOn: edit.editedOn }));
    expect(replied.replyTo?.text).toBe('new');
    expect(replied.text).toBe('m2');
    expect(other).toBe(untouched);
  });

  it('should replace only the last text of the edited conversation and keep the order', () => {
    const list = applyListEdit([conversation('c2'), conversation('c1')], {
      ...edit,
      lastMessageText: ' new ',
    });

    expect(list.map((item) => [item.id, item.lastMessageText])).toEqual([
      ['c2', 'old'],
      ['c1', 'new'],
    ]);
  });
});
