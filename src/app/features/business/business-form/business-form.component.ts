import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../../shared/components/detail-drawer/detail-drawer.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import {
  BUSINESS_CATEGORIES,
  BusinessCategory,
  BusinessFormInput,
  BusinessRecord,
  BusinessValidationErrors,
  StatementBasis,
} from '../business.models';
import { validateBusinessForm } from '../business.rules';

@Component({
  selector: 'er-business-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AppButtonComponent,
    DetailDrawerComponent,
    FormFieldComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './business-form.component.html',
  styleUrl: './business-form.component.scss',
})
export class BusinessFormComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);

  @Input() open = false;
  @Input() editingBusiness: BusinessRecord | null = null;
  @Input({ required: true }) existingBusinesses: readonly BusinessRecord[] = [];

  @Output() submitted = new EventEmitter<BusinessFormInput>();
  @Output() cancelled = new EventEmitter<void>();

  protected readonly categories = BUSINESS_CATEGORIES;
  protected selectedCategories = new Set<BusinessCategory>();
  protected showValidation = false;

  protected readonly form = this.fb.nonNullable.group({
    name: [''],
    financialYearEnd: ['2026-06-30'],
    statementBasis: ['consolidated' as StatementBasis],
  });

  get drawerTitle(): string {
    return this.editingBusiness ? 'Edit Business' : 'Add Business';
  }

  get drawerSubtitle(): string {
    return this.editingBusiness
      ? `Updating "${this.editingBusiness.name}"`
      : 'Create a business entry for Audited Accounts';
  }

  get validationErrors(): BusinessValidationErrors {
    if (!this.showValidation) {
      return { name: null, categories: null, financialYearEnd: null };
    }
    return validateBusinessForm(
      this.currentInput(),
      this.existingBusinesses,
      this.editingBusiness?.id ?? null
    ).errors;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['editingBusiness']) {
      if (this.open) {
        this.resetFormFromTarget();
      }
    }
  }

  isCategorySelected(category: BusinessCategory): boolean {
    return this.selectedCategories.has(category);
  }

  toggleCategory(category: BusinessCategory, event: Event): void {
    const input = event.target as HTMLInputElement | null;
    if (!input) {
      return;
    }
    if (input.checked) {
      this.selectedCategories.add(category);
    } else {
      this.selectedCategories.delete(category);
    }
  }

  onSubmit(): void {
    this.showValidation = true;
    const input = this.currentInput();
    const check = validateBusinessForm(
      input,
      this.existingBusinesses,
      this.editingBusiness?.id ?? null
    );
    if (!check.isValid) {
      return;
    }
    this.submitted.emit(input);
  }

  onCancel(): void {
    this.showValidation = false;
    this.cancelled.emit();
  }

  private currentInput(): BusinessFormInput {
    const raw = this.form.getRawValue();
    return {
      name: raw.name,
      categories: this.categories.filter((cat) => this.selectedCategories.has(cat)),
      financialYearEnd: raw.financialYearEnd,
      statementBasis: raw.statementBasis,
    };
  }

  private resetFormFromTarget(): void {
    this.showValidation = false;
    if (this.editingBusiness) {
      this.form.reset({
        name: this.editingBusiness.name,
        financialYearEnd: this.editingBusiness.financialYearEnd,
        statementBasis: this.editingBusiness.statementBasis,
      });
      this.selectedCategories = new Set<BusinessCategory>(this.editingBusiness.categories);
    } else {
      this.form.reset({
        name: '',
        financialYearEnd: '2026-06-30',
        statementBasis: 'consolidated',
      });
      this.selectedCategories = new Set<BusinessCategory>();
    }
  }
}
