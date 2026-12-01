import { TranslationKey } from '@core/i18n/dictionary';
import { Message, MessageReply } from './chat';
import { quoteOf, replyFrom, replyText } from './chat-reply';

const translate = (key: TranslationKey): string => `[${key}]`;

const reply = (change: Partial<MessageReply> = {}): MessageReply => ({
  messageId: 'm1',
  senderUserId: 'them',
  kind: 'text',
  text: 'salom',
  fileName: null,
  ...change,
});

describe('chat reply rules', () => {
  it('should show the quoted text when there is one', () => {
    expect(replyText(reply({ kind: 'image', text: 'Mana' }), translate)).toBe('Mana');
  });

  it('should label a quote without text by its kind and a file by its name', () => {
    expect(replyText(reply({ kind: 'image', text: '' }), translate)).toBe(
      '[coachApp.chat.lastImage]',
    );
    expect(replyText(reply({ kind: 'voice', text: '' }), translate)).toBe(
      '[coachApp.chat.lastVoice]',
    );
    expect(replyText(reply({ kind: 'videoNote', text: '' }), translate)).toBe(
      '[coachApp.chat.lastVideoNote]',
    );
    expect(replyText(reply({ kind: 'file', text: '', fileName: 'analiz.pdf' }), translate)).toBe(
      'analiz.pdf',
    );
    expect(replyText(reply({ kind: 'file', text: '' }), translate)).toBe(
      '[coachApp.chat.lastFile]',
    );
  });

  it('should title the quote with the athlete name or with you for an own message', () => {
    const peer = { userId: 'them', name: 'Aziz' };

    expect(quoteOf(reply(), peer, translate)).toEqual({ title: 'Aziz', text: 'salom', icon: null });
    expect(
      quoteOf(reply({ senderUserId: 'coach', kind: 'voice', text: '' }), peer, translate),
    ).toEqual({ title: '[coachApp.chat.you]', text: '[coachApp.chat.lastVoice]', icon: 'mic' });
    expect(quoteOf(reply(), { userId: 'them', name: '' }, translate).title).toBe(
      '[coachApp.common.unknown]',
    );
  });

  it('should build the quote of a message from its first file', () => {
    const message: Message = {
      id: 'm1',
      conversationId: 'c1',
      senderUserId: 'them',
      kind: 'file',
      text: '',
      attachments: [
        {
          fileId: 'f1',
          url: '/files/f1',
          fileName: 'plan.pdf',
          contentType: 'application/pdf',
          sizeBytes: 1,
          durationSeconds: null,
          width: null,
          height: null,
          waveform: [],
        },
      ],
      sentOn: new Date('2026-12-01T09:00:00Z'),
      editedOn: null,
      replyTo: null,
    };

    expect(replyFrom(message)).toEqual(reply({ kind: 'file', text: '', fileName: 'plan.pdf' }));
  });
});
