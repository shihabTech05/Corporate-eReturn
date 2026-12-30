import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  QueryList,
  SimpleChanges,
  ViewChildren,
} from '@angular/core';
import {
  applyDigitBackspace,
  applyDigitInputAt,
  toDigitArray,
} from './digit-box-input.rules';

@Component({
  selector: 'er-digit-box-input',
  standalone: true,
  template: `
    <div
      class="digit-box-grid"
      [class.is-invalid]="invalid"
      role="group"
      [attr.aria-label]="resolvedGroupAriaLabel()"
      [attr.aria-describedby]="describedBy"
    >
      @for (cell of cells; track $index; let i = $index) {
        <input
          #digitInput
          [id]="i === 0 ? inputId : null"
          class="digit-box-cell"
          [class.is-filled]="cell !== ''"
          type="text"
          inputmode="numeric"
          [attr.autocomplete]="i === 0 ? 'off' : null"
          maxlength="14"
          [value]="cell"
          [attr.aria-label]="i === 0 ? null : cellAriaLabel(i)"
          [attr.aria-invalid]="invalid ? 'true' : null"
          (focus)="onFocus($event)"
          (input)="onInput(i, $event)"
          (paste)="onPaste(i, $event)"
          (keydown)="onKeydown(i, $event)"
        >
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
    }

    .digit-box-grid {
      display: grid;
      grid-template-columns: repeat(12, minmax(0, 1fr));
      gap: 0.4rem;
      width: 100%;
    }

    .digit-box-cell {
      width: 100%;
      min-width: 0;
      height: 48px;
      padding: 0;
      border: 1px solid #cbd5e1;
      border-radius: 0.5rem;
      background: #fff;
      color: #1e293b;
      font-family: var(--er-font-sans, 'Poppins', 'Noto Sans Bengali', 'Segoe UI', system-ui, -apple-system, sans-serif);
      font-variant-numeric: tabular-nums;
      font-size: 1rem;
      font-weight: 500;
      text-align: center;
      caret-color: #145da0;
      transition: border-color 140ms ease, box-shadow 140ms ease, background-color 140ms ease;

      &:hover {
        border-color: #94a3b8;
      }

      &:focus {
        outline: none;
        border-color: #145da0;
        box-shadow: 0 0 0 3px rgb(20 93 160 / 16%);
        position: relative;
        z-index: 1;
      }

      &.is-filled {
        border-color: #94a3b8;
      }
    }

    .digit-box-grid.is-invalid .digit-box-cell {
      border-color: #b42318;
    }

    @media (max-width: 575.98px) {
      .digit-box-grid {
        gap: 0.3rem;
      }

      .digit-box-cell {
        height: 48px;
        border-radius: 0.45rem;
        font-size: 0.95rem;
      }
    }

    @media (max-width: 479.98px) {
      .digit-box-grid {
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 0.42rem;
      }
    }

    @media (max-width: 359.98px) {
      .digit-box-grid {
        gap: 0.35rem;
      }
    }
  `],
})
export class DigitBoxInputComponent implements OnChanges {
  @ViewChildren('digitInput') private digitInputs?: QueryList<ElementRef<HTMLInputElement>>;

  @Input() length = 12;
  @Input() inputId = '';
  @Input() value = '';
  @Input() invalid = false;
  @Input() describedBy: string | null = null;
  @Input() groupAriaLabel = '';
  @Input() language: 'en' | 'bn' = 'en';

  @Output() readonly valueChange = new EventEmitter<string>();

  cells: string[] = Array.from({ length: 12 }, () => '');

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['length'] || changes['value']) {
      const normalizedIncoming = (this.value ?? '').replace(/\D/g, '').slice(0, this.length);
      if (changes['length'] || normalizedIncoming !== this.cells.join('')) {
        this.cells = toDigitArray(normalizedIncoming, this.length);
      }
    }
  }

  resolvedGroupAriaLabel(): string {
    if (this.groupAriaLabel) return this.groupAriaLabel;
    return this.language === 'bn' ? `${this.length} সংখ্যার ঘর` : `${this.length}-digit entry`;
  }

  cellAriaLabel(index: number): string {
    if (this.language === 'bn') {
      return `টিআইএন সংখ্যা ${index + 1} (${this.length}টির মধ্যে)`;
    }
    return `TIN digit ${index + 1} of ${this.length}`;
  }

  onFocus(event: FocusEvent): void {
    const input = event.target as HTMLInputElement | null;
    input?.select();
  }

  onInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement | null;
    if (!input) return;

    const result = applyDigitInputAt(this.cells, index, input.value, this.length);
    this.cells = result.digits;
    this.syncDomInputs();
    this.valueChange.emit(result.value);

    const hasDigits = /\d/.test(input.value) || result.digits[index] !== '';
    if (hasDigits) {
      this.focusCell(result.nextFocusIndex);
    }
  }

  onPaste(index: number, event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text') ?? '';
    const digitsOnly = text.replace(/\D/g, '');
    if (!digitsOnly) return;

    event.preventDefault();
    const result = applyDigitInputAt(this.cells, index, digitsOnly, this.length);
    this.cells = result.digits;
    this.syncDomInputs();
    this.valueChange.emit(result.value);
    this.focusCell(result.nextFocusIndex);
  }

  onKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace') {
      event.preventDefault();
      const result = applyDigitBackspace(this.cells, index, this.length);
      this.cells = result.digits;
      this.syncDomInputs();
      this.valueChange.emit(result.value);
      this.focusCell(result.nextFocusIndex);
      return;
    }

    if (event.key === 'Delete') {
      event.preventDefault();
      const next = this.cells.slice();
      next[index] = '';
      this.cells = next;
      this.syncDomInputs();
      this.valueChange.emit(next.join(''));
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (index > 0) this.focusCell(index - 1);
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (index < this.length - 1) this.focusCell(index + 1);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      this.focusCell(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      this.focusCell(this.length - 1);
    }
  }

  private syncDomInputs(): void {
    const inputs = this.digitInputs?.toArray() ?? [];
    for (let i = 0; i < inputs.length; i++) {
      const el = inputs[i].nativeElement;
      const expected = this.cells[i] ?? '';
      if (el.value !== expected) el.value = expected;
    }
  }

  private focusCell(index: number): void {
    const target = this.digitInputs?.get(index)?.nativeElement;
    if (target) {
      target.focus();
      target.select();
    }
  }
}
