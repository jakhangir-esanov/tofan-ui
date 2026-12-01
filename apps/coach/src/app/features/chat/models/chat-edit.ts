import { Conversation, Message, isMine } from './chat';
import { MessageKind } from './chat-attachment';

const EDITABLE_KINDS: ReadonlySet<MessageKind> = new Set<MessageKind>(['text', 'image', 'file']);

export interface MessageEdit {
  readonly conversationId: string;
  readonly messageId: string;
  readonly text: string;
  readonly editedOn: Date;
  readonly lastMessageText: string;
}

export function canEdit(message: Message, otherUserId: string, canWrite: boolean): boolean {
  return (
    canWrite &&
    otherUserId !== '' &&
    isMine(message, otherUserId) &&
    EDITABLE_KINDS.has(message.kind)
  );
}

export function canSaveEdit(message: Message, text: string): boolean {
  return message.kind !== 'text' || text.trim() !== '';
}

export function applyMessageEdit(messages: readonly Message[], edit: MessageEdit): Message[] {
  return messages.map((message) => {
    if (message.id === edit.messageId) {
      return { ...message, text: edit.text, editedOn: edit.editedOn };
    }
    if (message.replyTo?.messageId === edit.messageId) {
      return { ...message, replyTo: { ...message.replyTo, text: edit.text } };
    }
    return message;
  });
}

export function applyListEdit(
  conversations: readonly Conversation[],
  edit: MessageEdit,
): Conversation[] {
  return conversations.map((conversation) =>
    conversation.id === edit.conversationId
      ? { ...conversation, lastMessageText: edit.lastMessageText.trim() }
      : conversation,
  );
}
