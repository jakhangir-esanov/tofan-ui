import { Component, computed, input, output } from '@angular/core';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { Attachment } from '../../models/chat-attachment';
import { Message } from '../../models/chat';
import { Quote } from '../../models/chat-reply';
import { FileAttachment } from '../file-attachment/file-attachment';
import { ImageAlbum } from '../image-album/image-album';
import { MessageMeta } from '../message-meta/message-meta';
import { ReplyQuote } from '../reply-quote/reply-quote';
import { VideoNote } from '../video-note/video-note';
import { VoiceMessage } from '../voice-message/voice-message';

@Component({
  selector: 'coach-message-bubble',
  imports: [
    TranslatePipe,
    FileAttachment,
    ImageAlbum,
    MessageMeta,
    ReplyQuote,
    VideoNote,
    VoiceMessage,
  ],
  templateUrl: './message-bubble.html',
  styleUrl: './message-bubble.css',
  host: {
    '[class.is-mine]': 'mine()',
    '[class.is-media]': "message().kind === 'image'",
    '[class.is-photo-only]': "message().kind === 'image' && !hasText()",
    '[class.is-bare]': "message().kind === 'videoNote'",
  },
})
export class MessageBubble {
  readonly message = input.required<Message>();
  readonly mine = input(false);
  readonly read = input(false);
  readonly time = input.required<string>();
  readonly quote = input<Quote | null>(null);

  readonly imageOpened = output<number>();
  readonly fileOpened = output<Attachment>();
  readonly mediaFailed = output<void>();
  readonly quoteOpened = output<void>();

  protected readonly first = computed(() => this.message().attachments[0] ?? null);
  protected readonly hasText = computed(() => this.message().text !== '');
  protected readonly edited = computed(() => this.message().editedOn !== null);
}
