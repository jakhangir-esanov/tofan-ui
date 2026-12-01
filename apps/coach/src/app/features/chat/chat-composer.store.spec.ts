import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotificationService } from '@core/feedback/notification.service';
import { ChatComposerStore } from './chat-composer.store';
import { ChatEditStore } from './chat-edit.store';
import { ChatOutboxStore } from './chat-outbox.store';
import { ChatReplyStore } from './chat-reply.store';
import { ConversationStore } from './conversation.store';
import { Message } from './models/chat';
import { PreviewUrls } from './services/preview-urls.service';
import { VoiceRecordingStore } from './voice-recording.store';

const file = (name: string, size = 10): File => new File(['x'.repeat(size)], name);
const mine = (id: string, text: string): Message => ({
  id,
  conversationId: 'c1',
  senderUserId: 'coach',
  kind: 'text',
  text,
  attachments: [],
  sentOn: new Date(2026, 11, 1, 9, 0),
  editedOn: null,
  replyTo: null,
});

function createEdits() {
  const editing = signal<Message | null>(null);
  return {
    editing,
    start: vi.fn((message: Message) => editing.set(message)),
    cancel: vi.fn(() => editing.set(null)),
    canSave: vi.fn((text: string) => text.trim() !== ''),
    save: vi.fn(),
  };
}

function createReplies() {
  const replyingTo = signal<Message | null>(null);
  return {
    replyingTo,
    start: vi.fn((message: Message) => replyingTo.set(message)),
    cancel: vi.fn(() => replyingTo.set(null)),
  };
}

describe('ChatComposerStore', () => {
  const conversation = {
    canWrite: signal(true),
    otherUserId: signal('them'),
    name: signal('Aziz'),
    typed: vi.fn(),
  };
  let edits: ReturnType<typeof createEdits>;
  let replies: ReturnType<typeof createReplies>;
  const outbox = { send: vi.fn(), sendText: vi.fn(), sendingText: signal(false) };
  const previews = { create: vi.fn((picked: File) => `blob:${picked.name}`), revoke: vi.fn() };
  const notifications = { error: vi.fn(), failure: vi.fn() };
  const voice = { recording: signal(null), start: vi.fn(), finish: vi.fn(), cancel: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    conversation.canWrite.set(true);
    edits = createEdits();
    replies = createReplies();
    TestBed.configureTestingModule({
      providers: [
        ChatComposerStore,
        { provide: ConversationStore, useValue: conversation },
        { provide: ChatOutboxStore, useValue: outbox },
        { provide: PreviewUrls, useValue: previews },
        { provide: NotificationService, useValue: notifications },
        { provide: VoiceRecordingStore, useValue: voice },
        { provide: ChatEditStore, useValue: edits },
        { provide: ChatReplyStore, useValue: replies },
      ],
    });
  });

  it('should show the microphone until there is text or a picked file', () => {
    const store = TestBed.inject(ChatComposerStore);
    expect(store.showsMicrophone()).toBe(true);

    store.setDraft('hi');

    expect(store.showsMicrophone()).toBe(false);
    expect(conversation.typed).toHaveBeenCalledTimes(1);
  });

  it('should keep only accepted images with a preview when images are picked', () => {
    const store = TestBed.inject(ChatComposerStore);

    store.pick('image', [file('a.jpg'), file('b.heic'), file('c.png')]);

    expect(store.picked().map((picked) => picked.file.name)).toEqual(['a.jpg', 'c.png']);
    expect(store.picked()[0].previewUrl).toBe('blob:a.jpg');
    expect(store.pickedKind()).toBe('image');
    expect(notifications.error).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'StoredFile.UnsupportedContent' }),
    );
  });

  it('should refuse a second kind when files of another kind are picked', () => {
    const store = TestBed.inject(ChatComposerStore);
    store.pick('image', [file('a.jpg')]);

    store.pick('file', [file('plan.pdf')]);

    expect(store.picked()).toHaveLength(1);
    expect(notifications.failure).toHaveBeenCalledWith('coachApp.conversation.mixedAttachments');
  });

  it('should stop at ten files and say so when more are picked', () => {
    const store = TestBed.inject(ChatComposerStore);

    store.pick(
      'file',
      Array.from({ length: 12 }, (_, index) => file(`doc-${index}.pdf`)),
    );

    expect(store.picked()).toHaveLength(10);
    expect(store.picked()[0].previewUrl).toBeNull();
    expect(notifications.failure).toHaveBeenCalledWith('coachApp.conversation.tooManyAttachments', {
      max: 10,
    });
  });

  it('should hand the picked files and the caption to the outbox when sent', async () => {
    const store = TestBed.inject(ChatComposerStore);
    store.pick('image', [file('a.jpg')]);
    store.setDraft('Leg day');

    await store.send();

    expect(outbox.send).toHaveBeenCalledWith({
      kind: 'image',
      files: [expect.objectContaining({ previewUrl: 'blob:a.jpg' })],
      caption: 'Leg day',
      durationSeconds: null,
    });
    expect(store.picked()).toEqual([]);
    expect(store.draft()).toBe('');
    expect(previews.revoke).not.toHaveBeenCalled();
  });

  it('should restore the text when a text send fails', async () => {
    const store = TestBed.inject(ChatComposerStore);
    outbox.sendText.mockResolvedValueOnce(false);
    store.setDraft('hello');

    await store.send();

    expect(outbox.sendText).toHaveBeenCalledWith('hello');
    expect(store.draft()).toBe('hello');
  });

  it('should release the preview when a picked file is removed', () => {
    const store = TestBed.inject(ChatComposerStore);
    store.pick('image', [file('a.jpg')]);

    store.remove(store.picked()[0].id);

    expect(previews.revoke).toHaveBeenCalledWith('blob:a.jpg');
    expect(store.pickedKind()).toBeNull();
  });

  it('should put the message text into the draft and bring the typed text back when editing is cancelled', () => {
    const store = TestBed.inject(ChatComposerStore);
    store.setDraft('half typed');
    store.reply(mine('m0', 'question'));

    store.edit(mine('m1', 'salom'));
    expect(store.draft()).toBe('salom');
    expect(replies.cancel).toHaveBeenCalled();
    expect(store.showsMicrophone()).toBe(false);
    store.setDraft('salom!');
    store.cancelEdit();

    expect(edits.cancel).toHaveBeenCalled();
    expect(store.draft()).toBe('half typed');
    expect(store.focusRequests()).toBe(2);
    expect(conversation.typed).toHaveBeenCalledTimes(1);
  });

  it('should save the edit instead of sending a message and restore the earlier draft', async () => {
    const store = TestBed.inject(ChatComposerStore);
    store.setDraft('later');
    store.edit(mine('m1', 'salom'));
    store.setDraft('salom!');
    edits.save.mockImplementation(() => {
      edits.editing.set(null);
      return Promise.resolve(true);
    });

    await store.send();

    expect(edits.save).toHaveBeenCalledWith('salom!');
    expect(outbox.sendText).not.toHaveBeenCalled();
    expect(store.draft()).toBe('later');
  });

  it('should keep the edited text when saving the edit fails', async () => {
    const store = TestBed.inject(ChatComposerStore);
    store.edit(mine('m1', 'salom'));
    store.setDraft('salom!');
    edits.save.mockResolvedValue(false);

    await store.send();

    expect(store.draft()).toBe('salom!');
  });

  it('should not save an edit that the edit rules refuse', async () => {
    const store = TestBed.inject(ChatComposerStore);
    store.edit(mine('m1', 'salom'));
    store.setDraft('   ');

    await store.send();

    expect(store.canSend()).toBe(false);
    expect(edits.save).not.toHaveBeenCalled();
  });

  it('should leave editing when the coach replies to a message', () => {
    const store = TestBed.inject(ChatComposerStore);
    store.edit(mine('m1', 'salom'));

    store.reply(mine('m2', 'savol'));

    expect(edits.cancel).toHaveBeenCalled();
    expect(store.replyingTo()?.id).toBe('m2');
    expect(store.draft()).toBe('');
  });

  it('should keep the unsent text when the conversation turns read-only', () => {
    const store = TestBed.inject(ChatComposerStore);
    store.setDraft('draft');
    conversation.canWrite.set(false);

    expect(store.unsent()).toBe('draft');
  });
});
