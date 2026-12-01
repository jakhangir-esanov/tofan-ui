import {
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Icon } from '@coach/core/ui/icon/icon';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { Translator } from '@core/i18n/translator';
import { formatFileSize } from '@shared/utils/file-size';
import { acceptAttribute, maxUploadSize } from '@shared/utils/file-upload-rules';
import { ChatComposerStore, PickKind } from '../../chat-composer.store';
import { MESSAGE_MAX_LENGTH } from '../../models/chat';
import { MAX_ATTACHMENTS } from '../../models/chat-attachment';
import { OUTGOING_CATEGORIES } from '../../models/chat-outbox';
import { quoteOf, replyFrom, replyText } from '../../models/chat-reply';
import { KIND_ICONS } from '../../models/chat-text';
import { ComposerTray } from '../composer-tray/composer-tray';
import { ReplyQuote } from '../reply-quote/reply-quote';
import { VoiceRecordingBar } from '../voice-recording-bar/voice-recording-bar';

const IMAGE_TYPE_PREFIX = 'image/';

@Component({
  selector: 'coach-chat-composer',
  imports: [Icon, TranslatePipe, ComposerTray, ReplyQuote, VoiceRecordingBar],
  templateUrl: './chat-composer.html',
  styleUrl: './chat-composer.css',
  host: { '(document:pointerdown)': 'pointedOutside($event)' },
})
export class ChatComposer {
  protected readonly store = inject(ChatComposerStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly translator = inject(Translator);
  private readonly textarea = viewChild<ElementRef<HTMLTextAreaElement>>('textarea');
  private readonly imageInput = viewChild.required<ElementRef<HTMLInputElement>>('imageInput');
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  protected readonly menuOpen = signal(false);
  protected readonly maxLength = MESSAGE_MAX_LENGTH;
  protected readonly imageAccept = acceptAttribute(OUTGOING_CATEGORIES.image);
  protected readonly fileAccept = acceptAttribute(OUTGOING_CATEGORIES.file);
  protected readonly imageLimit = { max: MAX_ATTACHMENTS };
  protected readonly fileLimit = { size: formatFileSize(maxUploadSize(OUTGOING_CATEGORIES.file)) };
  protected readonly context = computed(() => {
    const t = this.translator.translate.bind(this.translator);
    const editing = this.store.editing();
    if (editing !== null) {
      const quote = {
        title: t('coachApp.conversation.editing'),
        text: replyText(replyFrom(editing), t),
        icon: KIND_ICONS[editing.kind],
      };
      return { icon: 'edit' as const, quote, closeLabel: t('coachApp.conversation.cancelEdit') };
    }
    const replyingTo = this.store.replyingTo();
    if (replyingTo === null) {
      return null;
    }
    const quote = quoteOf(replyFrom(replyingTo), this.store.peer(), t);
    return { icon: 'reply' as const, quote, closeLabel: t('coachApp.conversation.cancelReply') };
  });

  constructor() {
    afterRenderEffect(() => {
      if (this.store.focusRequests() > 0) {
        untracked(() => this.textarea()?.nativeElement.focus());
      }
    });
  }

  protected closeContext(): void {
    if (this.store.editing() !== null) {
      this.store.cancelEdit();
      return;
    }
    this.store.cancelReply();
  }

  protected attach(): void {
    const kind = this.store.pickedKind();
    if (kind !== null) {
      this.browse(kind);
      return;
    }
    this.menuOpen.update((open) => !open);
  }

  protected browse(kind: PickKind): void {
    this.menuOpen.set(false);
    (kind === 'image' ? this.imageInput() : this.fileInput()).nativeElement.click();
  }

  protected chosen(kind: PickKind, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    this.store.pick(kind, Array.from(event.target.files ?? []));
    event.target.value = '';
  }

  protected pasted(event: ClipboardEvent): void {
    const images = Array.from(event.clipboardData?.files ?? []).filter((file) =>
      file.type.startsWith(IMAGE_TYPE_PREFIX),
    );
    if (images.length > 0) {
      event.preventDefault();
      this.store.pick('image', images);
    }
  }

  protected typed(event: Event): void {
    if (event.target instanceof HTMLTextAreaElement) {
      this.store.setDraft(event.target.value);
    }
  }

  protected enter(event: Event): void {
    if (event instanceof KeyboardEvent && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void this.store.send();
    }
  }

  protected pointedOutside(event: PointerEvent): void {
    const inside = event.target instanceof Node && this.host.nativeElement.contains(event.target);
    if (this.menuOpen() && !inside) {
      this.menuOpen.set(false);
    }
  }
}
