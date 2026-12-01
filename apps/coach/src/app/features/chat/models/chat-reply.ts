import { IconName } from '@coach/core/ui/icon/icon-name';
import { Message, MessageReply } from './chat';
import { KIND_ICONS, Translate, previewText } from './chat-text';

export interface Quote {
  readonly title: string;
  readonly text: string;
  readonly icon: IconName | null;
}

export interface QuotePeer {
  readonly userId: string;
  readonly name: string;
}

export function replyFrom(message: Message): MessageReply {
  return {
    messageId: message.id,
    senderUserId: message.senderUserId,
    kind: message.kind,
    text: message.text,
    fileName: message.attachments[0]?.fileName ?? null,
  };
}

export function replyText(reply: MessageReply, translate: Translate): string {
  if (reply.text === '' && reply.kind === 'file' && reply.fileName !== null) {
    return reply.fileName;
  }
  return previewText(reply.kind, reply.text, translate);
}

export function quoteOf(reply: MessageReply, peer: QuotePeer, translate: Translate): Quote {
  const fromPeer = reply.senderUserId === peer.userId;
  return {
    title: fromPeer
      ? peer.name || translate('coachApp.common.unknown')
      : translate('coachApp.chat.you'),
    text: replyText(reply, translate),
    icon: KIND_ICONS[reply.kind],
  };
}
