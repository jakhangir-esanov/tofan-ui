import { Component, input } from '@angular/core';
import { Icon } from '@coach/core/ui/icon/icon';
import { Quote } from '../../models/chat-reply';

@Component({
  selector: 'coach-reply-quote',
  imports: [Icon],
  template: `
    <span class="title t-base5 font-semibold coach-ellipsis">{{ quote().title }}</span>
    <span class="text t-base5">
      @if (quote().icon; as icon) {
        <coach-icon [name]="icon" />
      }
      <span class="coach-ellipsis">{{ quote().text }}</span>
    </span>
  `,
  styleUrl: './reply-quote.css',
})
export class ReplyQuote {
  readonly quote = input.required<Quote>();
}
