import { Injectable, inject } from '@angular/core';
import { TranslationKey } from '@core/i18n/dictionary';
import { Translator } from '@core/i18n/translator';
import { SheetAction } from '@coach/core/ui/sheets/sheet-request';
import { Sheets } from '@coach/core/ui/sheets/sheets.service';
import { ConversationDeletionStore } from '../../conversation-deletion.store';

@Injectable()
export class ConversationMenu {
  private readonly sheets = inject(Sheets);
  private readonly translator = inject(Translator);
  private readonly deletion = inject(ConversationDeletionStore);

  actions(): SheetAction[] {
    return [
      {
        label: this.t('coachApp.conversation.deleteChat'),
        icon: 'trash',
        destructive: true,
        run: () => void this.confirmDelete(),
      },
    ];
  }

  private async confirmDelete(): Promise<void> {
    const answer = await this.sheets.confirmWithOption({
      title: this.t('coachApp.conversation.deleteChatTitle'),
      message: this.t('coachApp.conversation.deleteChatMessage'),
      optionLabel: this.t('coachApp.conversation.deleteChatForClient'),
      confirmLabel: this.t('coachApp.conversation.delete'),
      cancelLabel: this.t('coachApp.common.cancel'),
      destructive: true,
    });
    if (answer.confirmed) {
      await this.deletion.delete(answer.option);
    }
  }

  private t(key: TranslationKey): string {
    return this.translator.translate(key);
  }
}
