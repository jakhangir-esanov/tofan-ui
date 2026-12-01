import { signal } from '@angular/core';
import { revealMessage } from './message-reveal';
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

function createHistory(pages: readonly (readonly Message[])[]) {
  const messages = signal<readonly Message[]>([message('newest')]);
  const hasOlder = signal(true);
  let next = 0;
  const loadOlder = vi.fn(() => {
    const page = pages[next] ?? [];
    next += 1;
    messages.update((shown) => [...shown, ...page]);
    hasOlder.set(next < pages.length);
    return Promise.resolve();
  });
  return { messages, hasOlder, loadOlder };
}

describe('revealMessage', () => {
  it('should not load anything when the message is already shown', async () => {
    const history = createHistory([[message('older')]]);

    expect(await revealMessage(history, 'newest')).toBe(true);
    expect(history.loadOlder).not.toHaveBeenCalled();
  });

  it('should load older pages until the message is shown', async () => {
    const history = createHistory([[message('a')], [message('b')], [message('c')]]);

    expect(await revealMessage(history, 'b')).toBe(true);
    expect(history.loadOlder).toHaveBeenCalledTimes(2);
  });

  it('should give up when the history ends without the message', async () => {
    const history = createHistory([[message('a')]]);

    expect(await revealMessage(history, 'gone')).toBe(false);
    expect(history.loadOlder).toHaveBeenCalledTimes(1);
  });

  it('should give up when loading an older page brings nothing', async () => {
    const history = createHistory([[], [message('a')]]);
    history.loadOlder.mockImplementationOnce(() => Promise.resolve());

    expect(await revealMessage(history, 'a')).toBe(false);
  });
});
