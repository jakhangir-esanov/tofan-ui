import { IconName } from '../icon/icon-name';

export interface SheetAction {
  readonly label: string;
  readonly icon: IconName;
  readonly destructive?: boolean;
  readonly run: () => void;
}

export interface SheetChoice<T> {
  readonly value: T;
  readonly title: string;
  readonly subtitle?: string;
  readonly selected?: boolean;
}

export interface ConfirmSheet {
  readonly title: string;
  readonly message?: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly destructive?: boolean;
  readonly optionLabel?: string;
}

export interface OptionConfirmSheet extends ConfirmSheet {
  readonly optionLabel: string;
}

export interface OptionConfirmation {
  readonly confirmed: boolean;
  readonly option: boolean;
}

export interface PromptSheet {
  readonly title: string;
  readonly initial: string;
  readonly hint: string;
  readonly actionLabel: string;
  readonly maxLength?: number;
}

export interface PairSheet {
  readonly title: string;
  readonly initial: TextPair;
  readonly titleHint: string;
  readonly textHint: string;
  readonly actionLabel: string;
  readonly titleMaxLength?: number;
  readonly textMaxLength?: number;
  readonly titleRequired?: boolean;
}

export interface TextPair {
  readonly title: string;
  readonly text: string;
}

export const EMPTY_TEXT_PAIR: TextPair = { title: '', text: '' };

export type SheetRequest =
  | {
      readonly kind: 'confirm';
      readonly sheet: ConfirmSheet;
      readonly resolve: (confirmed: boolean, option: boolean) => void;
    }
  | {
      readonly kind: 'actions';
      readonly title: string;
      readonly actions: readonly SheetAction[];
      readonly resolve: () => void;
    }
  | {
      readonly kind: 'choose';
      readonly title: string;
      readonly choices: readonly SheetChoice<unknown>[];
      readonly resolve: (value: unknown) => void;
    }
  | {
      readonly kind: 'prompt';
      readonly sheet: PromptSheet;
      readonly resolve: (text: string | null) => void;
    }
  | {
      readonly kind: 'pair';
      readonly sheet: PairSheet;
      readonly resolve: (pair: TextPair | null) => void;
    };
