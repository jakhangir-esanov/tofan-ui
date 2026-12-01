import { Component, input } from '@angular/core';
import { Icon } from '@coach/core/ui/icon/icon';
import { TranslatePipe } from '@core/i18n/translate.pipe';

@Component({
  selector: 'coach-message-meta',
  imports: [Icon, TranslatePipe],
  template: `
    @if (edited()) {
      <span>{{ 'coachApp.conversation.edited' | t }}</span>
    }
    {{ time() }}
    @if (mine()) {
      <span class="ticks"
        ><coach-icon name="check" />
        @if (read()) {
          <coach-icon name="check" class="second" />
        }
      </span>
    }
  `,
  styleUrl: './message-meta.css',
  host: { class: 't-base6', '[class.is-overlay]': 'overlay()' },
})
export class MessageMeta {
  readonly time = input.required<string>();
  readonly mine = input(false);
  readonly read = input(false);
  readonly overlay = input(false);
  readonly edited = input(false);
}
