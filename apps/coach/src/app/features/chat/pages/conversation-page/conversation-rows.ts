import { formatTime } from '@coach/core/format/formats';
import { AppLocale } from '@core/i18n/locale';
import { Message, isMine, isRead, opensDay } from '../../models/chat';
import { canDelete } from '../../models/chat-deletion';
import { canEdit } from '../../models/chat-edit';
import { Quote, QuotePeer, quoteOf } from '../../models/chat-reply';
import { Translate, dayLabel } from '../../models/chat-text';

export interface MessageActions {
  readonly replyable: boolean;
  readonly editable: boolean;
  readonly deletable: boolean;
}

export interface ConversationRow extends MessageActions {
  readonly message: Message;
  readonly mine: boolean;
  readonly read: boolean;
  readonly quote: Quote | null;
  readonly time: string;
  readonly day: string | null;
}

export interface RowSource {
  readonly messages: readonly Message[];
  readonly peer: QuotePeer;
  readonly readUpTo: Date | null;
  readonly canWrite: boolean;
  readonly now: Date;
  readonly locale: AppLocale;
  readonly translate: Translate;
}

export function conversationRows(source: RowSource): ConversationRow[] {
  const { messages, peer, translate } = source;
  return messages.map((message, index) => {
    const mine = isMine(message, peer.userId);
    return {
      message,
      mine,
      read: mine && isRead(message, source.readUpTo),
      replyable: source.canWrite,
      editable: canEdit(message, peer.userId, source.canWrite),
      deletable: canDelete(message, peer.userId),
      quote: message.replyTo === null ? null : quoteOf(message.replyTo, peer, translate),
      time: formatTime(message.sentOn),
      day: opensDay(messages, index)
        ? dayLabel(message.sentOn, source.now, source.locale, translate)
        : null,
    };
  });
}
