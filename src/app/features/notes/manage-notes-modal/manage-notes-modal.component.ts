import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  signal,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { MANAGE_NOTES_CATALOG } from '../notes.mock-data';

@Component({
  selector: 'er-manage-notes-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppButtonComponent,
    DetailDrawerComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './manage-notes-modal.component.html',
  styleUrl: './manage-notes-modal.component.scss',
})
export class ManageNotesModalComponent implements OnChanges {
  @Input() open = false;

  @Output() closed = new EventEmitter<void>();
  @Output() proceedRequested = new EventEmitter<string>();

  protected readonly searchQuery = signal<string>('');
  protected readonly customExpanded = signal<boolean>(false);
  protected readonly customTitle = signal<string>('');
  protected readonly customError = signal<string | null>(null);
  protected readonly selectionError = signal<string | null>(null);

  protected readonly catalog = signal<string[]>([...MANAGE_NOTES_CATALOG]);
  protected readonly selectedTitle = signal<string | null>(null);

  protected readonly filteredCatalog = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const list = this.catalog();
    if (!q) {
      return list;
    }
    return list.filter((item) => item.toLowerCase().includes(q));
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open) {
      this.searchQuery.set('');
      this.customExpanded.set(false);
      this.customTitle.set('');
      this.customError.set(null);
      this.selectionError.set(null);
      this.selectedTitle.set(null);
    }
  }

  selectTitle(title: string): void {
    this.selectedTitle.set(title);
    this.selectionError.set(null);
  }

  addCustomField(): void {
    const trimmed = this.customTitle().trim();
    if (!trimmed) {
      this.customError.set('Enter a custom note title first.');
      return;
    }
    const exists = this.catalog().some((c) => c.toLowerCase() === trimmed.toLowerCase());
    if (!exists) {
      this.catalog.update((list) => [trimmed, ...list]);
    }
    this.selectedTitle.set(trimmed);
    this.customTitle.set('');
    this.customError.set(null);
    this.selectionError.set(null);
    this.searchQuery.set('');
  }

  proceed(): void {
    const chosen = this.selectedTitle();
    if (!chosen) {
      this.selectionError.set('Select a note template or add a custom field before proceeding.');
      return;
    }
    this.proceedRequested.emit(chosen);
  }
}
