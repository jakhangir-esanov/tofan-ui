import { TestBed } from '@angular/core/testing';
import { SheetHost } from './sheet-host';
import { TextPair } from './sheet-request';
import { Sheets } from './sheets.service';

describe('SheetHost pair sheet', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
      this.open = false;
    };
  });

  function open(titleRequired: boolean) {
    const fixture = TestBed.createComponent(SheetHost);
    const sheets = TestBed.inject(Sheets);
    const result = sheets.pair({
      title: 'Collection',
      initial: { title: ' Grija ', text: '' },
      titleHint: 'Name',
      textHint: 'Description',
      actionLabel: 'Save',
      titleRequired,
    });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, sheets, result, element };
  }

  function type(element: HTMLElement, selector: string, value: string): void {
    const field = element.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
    if (field === null) {
      throw new Error(`No ${selector}`);
    }
    field.value = value;
    field.dispatchEvent(new Event('input'));
  }

  function saveButton(element: HTMLElement): HTMLButtonElement {
    const button = element.querySelector<HTMLButtonElement>('.prompt > button');
    if (button === null) {
      throw new Error('No save button');
    }
    return button;
  }

  it('should start from the initial texts and return both trimmed', async () => {
    const { fixture, result, element } = open(true);
    expect(element.querySelector('input')?.value).toBe(' Grija ');

    type(element, 'textarea', ' Har kuni ');
    fixture.detectChanges();
    saveButton(element).click();

    await expect(result).resolves.toEqual<TextPair>({ title: 'Grija', text: 'Har kuni' });
  });

  it('should not save a required title left blank', () => {
    const { fixture, element } = open(true);

    type(element, 'input', '   ');
    fixture.detectChanges();

    expect(saveButton(element).disabled).toBe(true);
  });

  it('should return nothing when the sheet is dismissed', async () => {
    const { sheets, result } = open(false);

    sheets.dismiss();

    await expect(result).resolves.toBeNull();
  });
});

describe('SheetHost prompt sheet', () => {
  it('should return the typed text', async () => {
    HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
      this.open = true;
    };
    const fixture = TestBed.createComponent(SheetHost);
    const result = TestBed.inject(Sheets).prompt({
      title: 'Name',
      initial: 'Old',
      hint: 'Name',
      actionLabel: 'Save',
    });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector('input');
    if (input === null) {
      throw new Error('No input');
    }
    input.value = ' New ';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>('.prompt > button')?.click();

    await expect(result).resolves.toBe('New');
  });
});

describe('SheetHost confirm sheet with an option', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
      this.open = false;
    };
  });

  function open() {
    const fixture = TestBed.createComponent(SheetHost);
    const result = TestBed.inject(Sheets).confirmWithOption({
      title: 'Delete chat?',
      optionLabel: 'Also delete for the client',
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      destructive: true,
    });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const buttons = element.querySelectorAll<HTMLButtonElement>('.buttons > button');
    return { fixture, result, element, confirm: buttons[0], cancel: buttons[1] };
  }

  it('should start with the option off and return it with the confirmation', async () => {
    const { fixture, result, element, confirm } = open();
    const toggle = element.querySelector<HTMLButtonElement>('.option [role="switch"]');
    expect(element.querySelector('.option')?.textContent).toContain('Also delete for the client');
    expect(toggle?.getAttribute('aria-checked')).toBe('false');

    toggle?.click();
    fixture.detectChanges();
    confirm.click();

    await expect(result).resolves.toEqual({ confirmed: true, option: true });
  });

  it('should never report the option when the coach cancels', async () => {
    const { fixture, result, element, cancel } = open();

    element.querySelector<HTMLButtonElement>('.option [role="switch"]')?.click();
    fixture.detectChanges();
    cancel.click();

    await expect(result).resolves.toEqual({ confirmed: false, option: false });
  });
});
