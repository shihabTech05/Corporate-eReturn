import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  DataViewState,
  FinancialTableGroup,
  FinancialTableRow,
  StepNavigationConfig,
} from '../../core/models/ui.models';
import { ShellStateService } from '../../core/state/shell-state.service';
import { ToastService } from '../../core/state/toast.service';
import {
  calculateParentNetFromChildren,
  formatBdCurrency,
  parseCurrencyInput,
  reconcileBalanceSheet,
  validateDepreciationRate,
  validateUniqueNoteMapping,
} from '../../core/utils/financial-rules';
import { AppButtonComponent } from '../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent } from '../../shared/components/data-table/data-table.component';
import { DetailDrawerComponent } from '../../shared/components/detail-drawer/detail-drawer.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { HelpTipComponent } from '../../shared/components/help-tip/help-tip.component';
import { MobileActionBarComponent } from '../../shared/components/mobile-action-bar/mobile-action-bar.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { ProgressModalComponent } from '../../shared/components/progress-modal/progress-modal.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { TabNavComponent } from '../../shared/components/tab-nav/tab-nav.component';
import { TaxAssessmentComponent } from '../../shared/components/tax-assessment/tax-assessment.component';
import { ValidationMessageComponent } from '../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../shared/pipes/bd-currency.pipe';
import {
  BATCH0_WORKSPACE_TABS,
  EXISTING_NOTE_ASSIGNMENTS,
  SAMPLE_STATEMENT_GROUPS,
} from './design-system.mock-data';

@Component({
  selector: 'er-design-system-showcase',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    BdCurrencyPipe,
    AppButtonComponent,
    ConfirmDialogComponent,
    DataTableComponent,
    DetailDrawerComponent,
    FormFieldComponent,
    HelpTipComponent,
    MobileActionBarComponent,
    PageHeaderComponent,
    ProgressModalComponent,
    StatusBadgeComponent,
    TabNavComponent,
    TaxAssessmentComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './design-system-showcase.component.html',
  styleUrl: './design-system-showcase.component.scss',
})
export class DesignSystemShowcaseComponent {
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  protected readonly shell = inject(ShellStateService);

  protected readonly tabs = BATCH0_WORKSPACE_TABS;
  protected readonly activeTabId = signal<string>('all');
  protected readonly tableState = signal<DataViewState>('ready');
  protected readonly groups = signal<readonly FinancialTableGroup[]>(SAMPLE_STATEMENT_GROUPS);

  // Reconciliation demo state (matches screenshot imbalance vs reconciled)
  protected readonly simulateMismatch = signal<boolean>(true);
  protected readonly balanceCheck = computed(() => {
    const totalAssets = 93382781724;
    const totalEquity = 9767815312;
    const totalLiabilities = this.simulateMismatch() ? 94218424741 : 83614966412;
    return reconcileBalanceSheet(totalAssets, totalEquity, totalLiabilities);
  });

  // Interactive button loading state
  protected readonly isActionLoading = signal<boolean>(false);
  protected readonly isSavingDraft = signal<boolean>(false);

  // Step footer state
  private readonly stepLabels = [
    'All Foundation Patterns',
    'Tokens & Typography',
    'Controls & Feedback',
    'Forms & Rules',
    'Financial Table & Overlays',
  ] as const;

  protected readonly primaryTokens = [
    { name: 'Primary', token: '--er-primary', hex: '#145DA0', role: 'Primary buttons, links, active nav, progress' },
    { name: 'Primary Hover', token: '--er-primary-dark', hex: '#0F487D', role: 'Hover and darkened border contrast' },
    { name: 'Primary Active', token: '--er-primary-active', hex: '#0C3963', role: 'Pressed state' },
    { name: 'Primary Soft', token: '--er-primary-soft', hex: '#E8F1FA', role: 'Selected surface and info banner' },
    { name: 'Primary Tint', token: '--er-primary-tint', hex: '#D5E5F6', role: 'Grand total row and emphasized surface' },
    { name: 'Info Border', token: '--er-info-border', hex: '#BFD4EB', role: 'Selected cards and subtle dividers' },
    { name: 'Disabled', token: '--er-primary-disabled', hex: '#8FB1D4', role: 'Disabled primary fill' },
  ] as const;

  protected readonly supportingPalette = [
    { name: 'Main Ink', token: '--er-ink', hex: '#1E293B', role: 'Headings and body copy' },
    { name: 'Secondary Ink', token: '--er-ink-secondary', hex: '#475569', role: 'Navigation and table labels' },
    { name: 'Muted Ink', token: '--er-ink-muted', hex: '#606E80', role: 'Metadata, hints, table headers' },
    { name: 'Page Canvas', token: '--er-bg-page', hex: '#F5F7FB', role: 'Application background' },
    { name: 'Surface', token: '--er-bg-surface', hex: '#FFFFFF', role: 'Cards, tables, modals, drawers' },
    { name: 'Border', token: '--er-border', hex: '#DFE5EE', role: 'Hairline dividers and inputs' },
    { name: 'Success', token: '--er-success', hex: '#166534', role: 'Reconciled / saved confirmation' },
    { name: 'Warning', token: '--er-warning', hex: '#92400E', role: 'Pending decision / review alert' },
    { name: 'Error', token: '--er-danger', hex: '#B42318', role: 'Validation errors and destructive actions' },
  ] as const;

  protected readonly preservedServicePalettes = [
    { name: 'eReturn', className: '.tp-service--blue', hex: '#1A5FB4', bg: '#F1F6FC', border: '#D3E1F2' },
    { name: 'eTIN', className: '.tp-service--slate', hex: '#2B506E', bg: '#F2F5F8', border: '#D3DCE5' },
    { name: 'ReturnVerify / PSR', className: '.tp-service--violet', hex: '#3B4296', bg: '#F4F4FA', border: '#DCDDEC' },
    { name: 'TRMS', className: '.tp-service--gold', hex: '#8C5A16', bg: '#F9F6F0', border: '#E4DDD0' },
    { name: 'eTaxPayment (eTDS)', className: '.tp-service--teal', hex: '#0D6472', bg: '#F1F7F8', border: '#D2E3E6' },
    { name: 'eTaxService', className: '.tp-service--taupe', hex: '#5C5349', bg: '#F5F3F0', border: '#DDD8D1' },
  ] as const;

  protected readonly componentFamilies = [
    {
      family: 'Buttons & Actions',
      components: 'er-button (.er-ws-action-btn, .er-ws-foot-btn)',
      source: 'src/app/shared/components/app-button/',
      consumers: 'All workspace headers, footers, forms, and overlays',
      exceptions: 'Landing service card triggers keep custom artwork layout',
    },
    {
      family: 'Forms & Inputs',
      components: 'er-form-field, er-assessment-fieldset',
      source: 'src/app/shared/components/form-field/',
      consumers: 'Business form, Profile, Revised Return, Tax Assessment, Portal auth',
      exceptions: 'Auth OTP/phone use shared UI font with tabular numerals',
    },
    {
      family: 'Panels & Confirmations',
      components: 'er-detail-drawer, er-confirm-dialog, er-progress-modal, er-tax-assessment',
      source: 'src/app/shared/components/{detail-drawer,confirm-dialog,progress-modal,tax-assessment}/',
      consumers: 'Regular eReturn assessment panel, Revised Return panel, Manage Business, Rev10 capital gain panel, Portal dialogs',
      exceptions: 'Docked desktop side panels remain non-trapped so adjacent workspace stays interactive; blocking modals/sheets trap Tab/Shift+Tab',
    },
    {
      family: 'Tables & Lists',
      components: 'er-data-table, _statement-primitives.scss',
      source: 'src/app/shared/components/data-table/, src/app/shared/styles/_statement-primitives.scss',
      consumers: 'er-data-table in Showcase table demo; _statement-primitives.scss across Balance Sheet, Income Statement, Cash Flow, Changes in Equity, and Notes',
      exceptions: 'Editable financial statement grids retain _statement-primitives.scss for inline cell editing & reconciliation rules; Business list uses .er-biz-card list pattern',
    },
    {
      family: 'Navigation & Shell',
      components: 'er-tab-nav, er-mobile-action-bar, er-page-header, er-journey-guide',
      source: 'src/app/shared/components/{tab-nav,mobile-action-bar,page-header,journey-guide}/',
      consumers: 'er-tab-nav in Audited Accounts shell (pill), Income Computation shell (segmented), and Showcase (default); er-mobile-action-bar in Showcase (workspaces use .er-ws-foot / .er-stmt-foot primitives)',
      exceptions: 'Rev10 keeps standalone compact topbar (<= 80px) synced to er-shared-tokens.css',
    },
    {
      family: 'Cards & Sections',
      components: '.er-card, .er-section-bar, .er-modal-section-card',
      source: 'src/app/shared/styles/_workspace-primitives.scss',
      consumers: 'Dashboard, Tax Record, Profile, Notifications, Service Context, Tax Assessment',
      exceptions: '6 landing service cards preserve bespoke --service-* palettes and SVG illustrations',
    },
    {
      family: 'Feedback & Status',
      components: 'er-status-badge, er-validation-message, ToastService, skeletons',
      source: 'src/app/shared/components/{status-badge,validation-message}/',
      consumers: 'Balance sheet warnings, Save draft feedback, Empty/loading/error views, Profile & Business forms',
      exceptions: 'None — non-color-only icons + text required across all screens',
    },
    {
      family: 'Supporting Controls',
      components: 'er-help-tip, .er-icon-tile-btn, .er-linear-progress-track, focus-trap.ts',
      source: 'src/app/shared/components/help-tip/, src/app/shared/utils/focus-trap.ts',
      consumers: 'Tax Assessment steps, Drawers/Modals, Portal custom dialogs, Rev10 capital-gain panel',
      exceptions: 'Auditor Report Editor keeps prose sizes (12px–24px) and custom document formatting',
    },
  ] as const;

  protected readonly typeWeights = [
    {
      weight: 400,
      label: '400 Regular',
      usage: 'Body copy, table cell values, descriptions',
      en: 'Audited financial statements prepared under IFRS.',
      bn: 'আয়কর রিটার্ন ও নিরীক্ষিত হিসাব বিবরণী প্রস্তুত।',
    },
    {
      weight: 500,
      label: '500 Medium',
      usage: 'Form labels, sidebar navigation, secondary actions',
      en: 'Statement of Financial Position · Assessment Year',
      bn: 'আর্থিক অবস্থার বিবরণী · কর নির্ধারণ বর্ষ',
    },
    {
      weight: 600,
      label: '600 Semibold',
      usage: 'Headings, primary actions, section totals, badges',
      en: 'Total Assets & Tax Payable Reconciliation',
      bn: 'মোট সম্পদ ও প্রদেয় করের সমন্বয়',
    },
  ] as const;

  protected readonly typeScale = [
    {
      role: 'Supporting / Metadata / Badges / Table Headers',
      rem: '0.875rem',
      px: '14px',
      weight: 500,
      sample: 'Step 3 of 10 · 30 JUN 2026 (BDT) · নিরীক্ষা প্রতিবেদন',
      className: 'er-scale-sm',
    },
    {
      role: 'Body / Inputs / Buttons / Table Values',
      rem: '1rem',
      px: '16px',
      weight: 400,
      sample: 'Property, Plant and Equipment — মোট সম্পদ ৩৭,৭৬,১০,৭২,৪৯৪',
      className: 'er-scale-base',
    },
    {
      role: 'Section Headings',
      rem: '1.25rem',
      px: '20px',
      weight: 600,
      sample: 'Non-Current Assets & Notes · অস্থাবর সম্পত্তি',
      className: 'er-scale-lg',
    },
    {
      role: 'Page Headings',
      rem: '1.5rem',
      px: '24px',
      weight: 600,
      sample: 'Corporate eReturn Workspace · কর্পোরেট ই-রিটার্ন',
      className: 'er-scale-xl',
    },
    {
      role: 'Major Dashboard Figures',
      rem: '2rem',
      px: '32px',
      weight: 600,
      sample: '৳ 9,338,27,81,724',
      className: 'er-scale-2xl',
    },
  ] as const;

  protected readonly stepConfig = computed<StepNavigationConfig>(() => {
    const tabMap: readonly string[] = ['all', 'foundation', 'controls', 'forms', 'tables'];
    const idx = Math.max(0, tabMap.indexOf(this.activeTabId()));
    return {
      currentStep: idx + 1,
      totalSteps: tabMap.length,
      currentStepLabel: this.stepLabels[idx] ?? this.stepLabels[0],
      previousLabel: 'Previous',
      nextLabel: idx === tabMap.length - 1 ? 'Review Complete' : 'Save & Continue',
      canGoPrevious: idx > 0,
      canGoNext: idx < tabMap.length - 1,
      isSavingDraft: this.isSavingDraft(),
      lastSavedLabel: this.shell.lastDraftSavedAt(),
    };
  });

  // Drawer, Progress Modal, Tax Assessment & Confirm Dialog states
  protected readonly drawerOpen = signal<boolean>(false);
  protected readonly drawerTitle = signal<string>('Account Head Inspector');
  protected readonly drawerSubtitle = signal<string>('Shared Detail Drawer');
  protected readonly inspectedRow = signal<FinancialTableRow | null>(null);
  protected readonly drawerNoteDraft = signal<string>('');
  protected readonly confirmOpen = signal<boolean>(false);

  protected readonly progressModalOpen = signal<boolean>(false);
  protected readonly progressModalStep = signal<1 | 2 | 3>(1);
  protected readonly progressModalDirty = signal<boolean>(true);
  protected readonly progressModalStatus = signal<string>('Unsaved changes');
  protected readonly taxAssessmentDemoOpen = signal<boolean>(false);

  // Reactive Form demonstrating all field types + audited-accounts edge-case validators
  protected readonly validationForm = this.fb.nonNullable.group({
    accountHead: ['Property, Plant and Equipment (Sub-head)', [Validators.required, Validators.minLength(3)]],
    noteNumber: ['14', [Validators.required]],
    depreciationRate: ['15', [Validators.required]],
    reportingDate: ['2026-06-30', [Validators.required]],
    statementBasis: ['consolidated', [Validators.required]],
    presentationMode: ['extended', [Validators.required]],
    includeComparative: [true],
    childAdditionSign: ['+' as '+' | '-'],
    childAdditionAmount: ['10,00,000'],
    childDeductionSign: ['-' as '+' | '-'],
    childDeductionAmount: ['39,14,57,877'],
    noteDescription: [
      'Property, plant and equipment are stated at cost or revalued amount less accumulated depreciation.',
    ],
  });

  // Reactive derived validation outputs
  get noteValidationError(): string | null {
    const ctrl = this.validationForm.controls.noteNumber;
    if (ctrl.hasError('required') && (ctrl.dirty || ctrl.touched)) {
      return 'Note number is required.';
    }
    const duplicate = validateUniqueNoteMapping(
      ctrl.value,
      'demo-subhead',
      EXISTING_NOTE_ASSIGNMENTS
    );
    return duplicate.isDuplicate ? duplicate.message : null;
  }

  get depreciationError(): string | null {
    const ctrl = this.validationForm.controls.depreciationRate;
    const result = validateDepreciationRate(ctrl.value);
    return result.isValid ? null : result.message;
  }

  get accountHeadError(): string | null {
    const ctrl = this.validationForm.controls.accountHead;
    if (!ctrl.invalid || (!ctrl.dirty && !ctrl.touched)) {
      return null;
    }
    if (ctrl.hasError('required')) {
      return 'Account head name is required.';
    }
    return 'Account head name must be at least 3 characters.';
  }

  get computedParentFormatted(): string {
    const addAmt = parseCurrencyInput(this.validationForm.controls.childAdditionAmount.value) ?? 0;
    const dedAmt = parseCurrencyInput(this.validationForm.controls.childDeductionAmount.value) ?? 0;

    const net = calculateParentNetFromChildren([
      {
        id: 'child-1',
        label: 'Gross carrying value',
        sign: this.validationForm.controls.childAdditionSign.value,
        magnitude: addAmt,
      },
      {
        id: 'child-2',
        label: 'Accumulated offset',
        sign: this.validationForm.controls.childDeductionSign.value,
        magnitude: dedAmt,
      },
    ]);
    return formatBdCurrency(net.netValue);
  }

  get computedParentIsNegative(): boolean {
    const addAmt = parseCurrencyInput(this.validationForm.controls.childAdditionAmount.value) ?? 0;
    const dedAmt = parseCurrencyInput(this.validationForm.controls.childDeductionAmount.value) ?? 0;
    return calculateParentNetFromChildren([
      {
        id: 'child-1',
        label: 'Gross carrying value',
        sign: this.validationForm.controls.childAdditionSign.value,
        magnitude: addAmt,
      },
      {
        id: 'child-2',
        label: 'Accumulated offset',
        sign: this.validationForm.controls.childDeductionSign.value,
        magnitude: dedAmt,
      },
    ]).isNegative;
  }

  shouldShowSection(section: 'foundation' | 'controls' | 'forms' | 'tables'): boolean {
    const current = this.activeTabId();
    return current === 'all' || current === section;
  }

  onTabChange(tabId: string): void {
    this.activeTabId.set(tabId);
  }

  toggleBalanceReconciliation(): void {
    this.simulateMismatch.update((v) => !v);
    const check = this.balanceCheck();
    this.toast.show(
      check.isBalanced ? 'Balance Sheet Reconciled' : 'Balance Sheet Mismatch Simulated',
      check.isBalanced ? 'success' : 'warning',
      check.isBalanced
        ? 'Total Assets now equals Total Equity and Liabilities.'
        : 'Displaying inline accounting equation validation banner.'
    );
  }

  triggerSampleLoading(): void {
    this.isActionLoading.set(true);
    window.setTimeout(() => {
      this.isActionLoading.set(false);
      this.toast.show(
        'Action completed',
        'success',
        'Loading button returned to its interactive state.'
      );
    }, 900);
  }

  triggerToast(variant: 'success' | 'warning' | 'danger'): void {
    const map = {
      success: {
        title: 'Draft saved locally',
        detail: 'Mock UI state updated in memory (no server submission).',
      },
      warning: {
        title: 'Unresolved specification reminder',
        detail: 'CA lookup identifier (TIN vs DVC) remains pending confirmation.',
      },
      danger: {
        title: 'Duplicate note blocked',
        detail: 'Note 8 is already linked to Property, Plant and Equipment.',
      },
    };
    this.toast.show(map[variant].title, variant, map[variant].detail);
  }

  applyInvalidEdgeCases(): void {
    this.validationForm.patchValue({
      noteNumber: '8',
      depreciationRate: '125',
    });
    this.validationForm.markAllAsTouched();
    this.toast.show(
      'Validation errors triggered',
      'danger',
      'Duplicate note (8) and out-of-range depreciation rate (125%) are flagged inline.'
    );
  }

  onValidateFormSubmit(): void {
    this.validationForm.markAllAsTouched();
    if (this.validationForm.invalid || this.noteValidationError || this.depreciationError) {
      this.toast.show(
        'Please resolve highlighted form errors',
        'danger',
        'Check Note Number uniqueness and Depreciation Rate range (0%–100%).'
      );
      return;
    }
    this.toast.show(
      'Form validation passed',
      'success',
      `Account head "${this.validationForm.controls.accountHead.value}" is valid.`
    );
  }

  setTableState(state: DataViewState): void {
    this.tableState.set(state);
  }

  openManageBusinessDrawer(): void {
    this.inspectedRow.set(null);
    this.drawerTitle.set('Manage Business Context (Preview)');
    this.drawerSubtitle.set('Shared Detail Drawer — Desktop Panel / Mobile Sheet');
    this.drawerNoteDraft.set(this.shell.activeBusinessName());
    this.drawerOpen.set(true);
  }

  openRowDrawer(row: FinancialTableRow): void {
    this.inspectedRow.set(row);
    this.drawerTitle.set(row.label);
    this.drawerSubtitle.set(row.noteNumber ? `Linked to Note ${row.noteNumber}` : 'Computed Account Head');
    this.drawerNoteDraft.set(row.helperText || 'Audited comparative figures verified against trial balance.');
    this.drawerOpen.set(true);
  }

  openManageFieldsDrawer(group: FinancialTableGroup): void {
    this.inspectedRow.set(null);
    this.drawerTitle.set(`Manage Fields — ${group.title}`);
    this.drawerSubtitle.set('Batch 3+ interactive checklist container preview');
    this.drawerNoteDraft.set(`${group.rows.length} account heads currently active in ${group.title}.`);
    this.drawerOpen.set(true);
  }

  onDrawerNoteInput(event: Event): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement | null;
    if (target) {
      this.drawerNoteDraft.set(target.value);
    }
  }

  saveDrawerChanges(): void {
    this.drawerOpen.set(false);
    this.toast.show(
      'Drawer changes applied',
      'success',
      `Updated prototype view for ${this.drawerTitle()}.`
    );
  }

  confirmResetDemo(): void {
    this.confirmOpen.set(false);
    this.simulateMismatch.set(true);
    this.tableState.set('ready');
    this.validationForm.reset({
      accountHead: 'Property, Plant and Equipment (Sub-head)',
      noteNumber: '14',
      depreciationRate: '15',
      reportingDate: '2026-06-30',
      statementBasis: 'consolidated',
      presentationMode: 'extended',
      includeComparative: true,
      childAdditionSign: '+',
      childAdditionAmount: '10,00,000',
      childDeductionSign: '-',
      childDeductionAmount: '39,14,57,877',
      noteDescription:
        'Property, plant and equipment are stated at cost or revalued amount less accumulated depreciation.',
    });
    this.toast.show('Showcase reset', 'info', 'All demo controls restored to initial values.');
  }

  onStepPrevious(): void {
    const order = ['all', 'foundation', 'controls', 'forms', 'tables'];
    const idx = order.indexOf(this.activeTabId());
    if (idx > 0) {
      this.activeTabId.set(order[idx - 1]);
    }
  }

  onStepNext(): void {
    const order = ['all', 'foundation', 'controls', 'forms', 'tables'];
    const idx = order.indexOf(this.activeTabId());
    if (idx >= 0 && idx < order.length - 1) {
      this.activeTabId.set(order[idx + 1]);
    }
  }

  onSaveDraft(): void {
    this.isSavingDraft.set(true);
    window.setTimeout(() => {
      this.isSavingDraft.set(false);
      this.shell.markDraftSaved();
      this.toast.show(
        'Draft saved locally',
        'success',
        'Prototype draft timestamp updated for this session.'
      );
    }, 450);
  }

  openProgressModalDemo(step: 1 | 2 | 3 = 1): void {
    this.progressModalStep.set(step);
    this.progressModalDirty.set(true);
    this.progressModalStatus.set('Unsaved changes');
    this.progressModalOpen.set(true);
  }

  onProgressModalBack(): void {
    const step = this.progressModalStep();
    if (step === 1) {
      this.progressModalOpen.set(false);
      return;
    }
    this.progressModalStep.set((step - 1) as 1 | 2 | 3);
  }

  onProgressModalSaveDraft(): void {
    this.progressModalDirty.set(false);
    const now = new Date();
    this.progressModalStatus.set(
      `Saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    );
    this.toast.show('Modal draft saved', 'success', 'Progress modal demo draft saved.');
  }

  onProgressModalNext(): void {
    const step = this.progressModalStep();
    if (step < 3) {
      this.progressModalStep.set((step + 1) as 1 | 2 | 3);
      return;
    }
    this.progressModalOpen.set(false);
    this.toast.show('Progress modal completed', 'success', 'All 3 steps verified.');
  }
}
