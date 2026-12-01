import { NotFoundError } from '@shared/models/errors/not-found.error';
import { Message, isMine } from './chat';

export const MESSAGE_NOT_FOUND_CODE = 'Chat.MessageNotFound';
export const CONVERSATION_NOT_FOUND_CODE = 'Chat.ConversationNotFound';

export interface ConversationDeletion {
  readonly conversationId: string;
  readonly forEveryone: boolean;
}

export function canDelete(message: Message, otherUserId: string): boolean {
  return otherUserId !== '' && isMine(message, otherUserId);
}

export function isAlreadyDeleted(error: unknown): boolean {
  return error instanceof NotFoundError && error.code === MESSAGE_NOT_FOUND_CODE;
}

export function isConversationGone(error: unknown): boolean {
  return error instanceof NotFoundError && error.code === CONVERSATION_NOT_FOUND_CODE;
}
