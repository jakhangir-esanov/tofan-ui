import { ConversationStore } from './conversation.store';

export type RevealableHistory = Pick<ConversationStore, 'messages' | 'hasOlder' | 'loadOlder'>;

export async function revealMessage(
  history: RevealableHistory,
  messageId: string,
): Promise<boolean> {
  const shown = (): boolean => history.messages().some((message) => message.id === messageId);
  while (!shown() && history.hasOlder()) {
    const before = history.messages().length;
    await history.loadOlder();
    if (history.messages().length === before) {
      return false;
    }
  }
  return shown();
}
