import { TranslationKey } from '@core/i18n/dictionary';
import { Message } from '../../models/chat';
import { MessageKind } from '../../models/chat-attachment';
import { conversationRows } from './conversation-rows';

const translate = (key: TranslationKey): string => `[${key}]`;

const message = (id: string, sender: string, kind: MessageKind = 'text'): Message => ({
  id,
  conversationId: 'c1',
  senderUserId: sender,
  kind,
  text: id,
  attachments: [],
  sentOn: new Date(2026, 11, 1, 9, 0),
  editedOn: null,
  replyTo: null,
});

function rows(messages: readonly Message[], canWrite: boolean) {
  return conversationRows({
    messages,
    peer: { userId: 'them', name: 'Aziz' },
    readUpTo: null,
    canWrite,
    now: new Date(2026, 11, 1, 12, 0),
    locale: 'en',
    translate,
  });
}

describe('conversationRows', () => {
  it('should allow reply on every message and edit only on own editable ones', () => {
    const [voice, text, theirs] = rows(
      [message('m3', 'coach', 'voice'), message('m2', 'coach'), message('m1', 'them')],
      true,
    );

    expect([voice.replyable, voice.editable, voice.deletable]).toEqual([true, false, true]);
    expect([text.replyable, text.editable, text.deletable]).toEqual([true, true, true]);
    expect([theirs.replyable, theirs.editable, theirs.deletable]).toEqual([true, false, false]);
  });

  it('should keep only delete for own messages when the conversation is read-only', () => {
    const [row] = rows([message('m1', 'coach')], false);

    expect([row.replyable, row.editable, row.deletable]).toEqual([false, false, true]);
  });

  it('should build the quote of a reply from the quoted message', () => {
    const reply = {
      ...message('m2', 'coach'),
      replyTo: {
        messageId: 'm1',
        senderUserId: 'them',
        kind: 'image' as const,
        text: '',
        fileName: null,
      },
    };

    const [row, plain] = rows([reply, message('m1', 'them')], true);

    expect(row.quote).toEqual({ title: 'Aziz', text: '[coachApp.chat.lastImage]', icon: 'image' });
    expect(plain.quote).toBeNull();
  });
});
