import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LocaleStore } from '@core/i18n/locale.store';
import { ChatComposerStore, PickKind } from '../../chat-composer.store';
import { Message } from '../../models/chat';
import { PickedFile } from '../../models/chat-outbox';
import { RecordingState } from '../../voice-recording.store';
import { ChatComposer } from './chat-composer';

function createFakeStore() {
  const draft = signal('');
  const picked = signal<readonly PickedFile[]>([]);
  return {
    draft,
    picked,
    pickedKind: signal<PickKind | null>(null),
    recording: signal<RecordingState | null>(null),
    maxAttachments: 10,
    hasPicked: computed(() => picked().length > 0),
    canSend: computed(() => draft().trim() !== ''),
    showsMicrophone: computed(() => draft().trim() === ''),
    editing: signal<Message | null>(null),
    replyingTo: signal<Message | null>(null),
    peer: signal({ userId: 'them', name: 'Aziz' }),
    focusRequests: signal(0),
    cancelEdit: vi.fn(),
    cancelReply: vi.fn(),
    setDraft: vi.fn((text: string) => draft.set(text)),
    pick: vi.fn(),
    remove: vi.fn(),
    send: vi.fn(),
    startRecording: vi.fn(),
    finishRecording: vi.fn(),
    cancelRecording: vi.fn(),
  };
}

describe('ChatComposer', () => {
  let store: ReturnType<typeof createFakeStore>;

  beforeEach(() => {
    store = createFakeStore();
    TestBed.configureTestingModule({
      providers: [{ provide: ChatComposerStore, useValue: store }],
    });
    TestBed.inject(LocaleStore).setLocale('en');
  });

  function render() {
    const fixture = TestBed.createComponent(ChatComposer);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const textarea = host.querySelector('textarea');
    if (textarea === null) {
      throw new Error('The text field is not shown.');
    }
    return { fixture, host, textarea };
  }

  function paste(target: HTMLElement, files: File[]): Event {
    const event = new Event('paste', { cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { files } });
    target.dispatchEvent(event);
    return event;
  }

  it('should take only pasted images and keep plain text pastes', () => {
    const { textarea } = render();
    const image = new File(['x'], 'shot.png', { type: 'image/png' });

    const withImage = paste(textarea, [image, new File(['x'], 'a.txt', { type: 'text/plain' })]);
    const withText = paste(textarea, []);

    expect(store.pick).toHaveBeenCalledWith('image', [image]);
    expect(store.pick).toHaveBeenCalledTimes(1);
    expect(withImage.defaultPrevented).toBe(true);
    expect(withText.defaultPrevented).toBe(false);
  });

  it('should send on Enter but not on Shift+Enter or while composing', () => {
    const { textarea } = render();

    textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true }));
    textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }));
    expect(store.send).not.toHaveBeenCalled();

    textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(store.send).toHaveBeenCalledTimes(1);
  });

  it('should open the attach menu and close it on a click outside', () => {
    const { fixture, host } = render();

    host.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.click();
    fixture.detectChanges();
    expect(host.querySelectorAll('.menu .item')).toHaveLength(2);
    expect(host.querySelector('.menu')?.textContent).toContain('up to 10');

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(host.querySelector('.menu')).toBeNull();
  });

  it('should pick the chosen files and clear the input for the next choice', () => {
    const { host } = render();
    const input = host.querySelectorAll<HTMLInputElement>('input[type="file"]')[1];
    const file = new File(['x'], 'plan.pdf');
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });

    input.dispatchEvent(new Event('change'));

    expect(store.pick).toHaveBeenCalledWith('file', [file]);
    expect(input.value).toBe('');
  });

  it('should show the microphone for an empty draft and the send button for text', () => {
    const { fixture, host } = render();
    expect(host.querySelector('[aria-label="Record a voice message"]')).not.toBeNull();

    store.draft.set('salom');
    fixture.detectChanges();

    expect(host.querySelector('[aria-label="Record a voice message"]')).toBeNull();
    expect(host.querySelector('button[type="submit"]')).not.toBeNull();
  });
  const own = (kind: Message['kind'], text: string): Message => ({
    id: 'm1',
    conversationId: 'c1',
    senderUserId: 'coach',
    kind,
    text,
    attachments: [],
    sentOn: new Date(2026, 11, 1, 9, 0),
    editedOn: null,
    replyTo: null,
  });

  it('should show the quoted message while replying and cancel the reply from its close button', () => {
    const { fixture, host } = render();
    store.replyingTo.set({ ...own('text', 'savol'), senderUserId: 'them' });
    fixture.detectChanges();

    expect(host.querySelector('.context coach-reply-quote')?.textContent).toContain('Aziz');
    expect(host.querySelector('.context coach-reply-quote')?.textContent).toContain('savol');
    host.querySelector<HTMLButtonElement>('[aria-label="Cancel reply"]')?.click();

    expect(store.cancelReply).toHaveBeenCalled();
  });

  it('should offer save instead of send and hide the attach button while editing', () => {
    const { fixture, host, textarea } = render();
    store.editing.set(own('image', ''));
    store.draft.set('Mana');
    fixture.detectChanges();

    expect(host.querySelector('.context')?.textContent).toContain('Editing');
    expect(host.querySelector('.context')?.textContent).toContain('Photo');
    expect(host.querySelector('[aria-label="Save"]')).not.toBeNull();
    expect(host.querySelector('.attach.is-hidden')).not.toBeNull();
    textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(store.cancelEdit).toHaveBeenCalled();
  });
});
