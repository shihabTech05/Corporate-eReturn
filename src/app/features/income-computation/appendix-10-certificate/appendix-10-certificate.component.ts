import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, Output, signal } from '@angular/core';
import { AccountSessionService } from '../../../core/state/account-session.service';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { resolveEffectiveIncomePeriod } from '../../../core/state/workspace-slice.rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../shared/pipes/bd-currency.pipe';
import { BusinessStateService } from '../../business/business-state.service';
import { IncomeComputationStateService } from '../income-computation-state.service';
import {
  deriveCertificatePeriods,
  validateProfessionalInfo,
} from '../income-computation.rules';

@Component({
  selector: 'er-appendix-10-certificate',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    BdCurrencyPipe,
    EmptyStateComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './appendix-10-certificate.component.html',
  styleUrl: './appendix-10-certificate.component.scss',
})
export class Appendix10CertificateComponent {
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly shell = inject(ShellStateService);
  protected readonly businessState = inject(BusinessStateService);
  protected readonly icState = inject(IncomeComputationStateService);

  @Output() manageBusinessRequested = new EventEmitter<void>();
  @Output() backToComputationRequested = new EventEmitter<void>();

  protected readonly language = signal<'en' | 'bn'>('en');

  protected readonly periodMeta = computed(() => {
    const ay = this.shell.selectedAssessmentYear();
    if (this.accountSession.isIndividual()) {
      const indLink = this.icState.individualBusinessLinkage();
      const effective = resolveEffectiveIncomePeriod(
        ay,
        indLink?.returnPeriodTo ?? undefined,
        indLink?.returnPeriodFrom || indLink?.returnPeriodTo
          ? {
              incomeFromDate: indLink.returnPeriodFrom ?? '',
              incomeToDate: indLink.returnPeriodTo ?? '',
            }
          : null,
      );
      return deriveCertificatePeriods(effective.toDate, ay, effective.fromDate);
    }
    const biz = this.businessState.selectedBusiness();
    const effective = resolveEffectiveIncomePeriod(
      ay,
      biz?.financialYearEnd,
      this.shell.getAssessmentDraft(biz?.id, ay),
    );
    return deriveCertificatePeriods(effective.toDate, ay, effective.fromDate);
  });

  protected readonly effectiveTaxpayerName = computed<string>(() => {
    const data = this.icState.activeData();
    if (this.accountSession.isIndividual()) {
      const indLink = this.icState.individualBusinessLinkage();
      return indLink?.taxpayerName || data?.taxpayerName || 'Individual Taxpayer';
    }
    return data?.taxpayerName || '';
  });

  protected readonly effectiveTaxpayerTin = computed<string>(() => {
    const data = this.icState.activeData();
    if (this.accountSession.isIndividual()) {
      return this.accountSession.activeIndividualTin() || data?.taxpayerTin || '';
    }
    return data?.taxpayerTin || '';
  });

  protected readonly effectiveTotalIncome = computed<{
    readonly amount: number;
    readonly hasLinkedReturnHeads: boolean;
  }>(() => {
    const totals = this.icState.totals();
    const businessIncome = totals?.incomeFromBusiness ?? 0;
    if (!this.accountSession.isIndividual()) {
      return { amount: businessIncome, hasLinkedReturnHeads: false };
    }
    const indLink = this.icState.individualBusinessLinkage();
    if (indLink && indLink.origin !== 'none' && indLink.nonBusinessReturnIncome !== null) {
      return {
        amount: indLink.nonBusinessReturnIncome + businessIncome,
        hasLinkedReturnHeads: true,
      };
    }
    return { amount: businessIncome, hasLinkedReturnHeads: false };
  });

  protected readonly professionalValidation = computed(() => {
    const data = this.icState.activeData();
    if (!data) {
      return {
        isValid: false,
        nameError: 'Name of Registered CA / CMA / Income Tax Lawyer is required.',
        designationError: 'Designation is required.',
        memberNumberError: 'Member / Registration No. is required.',
      };
    }
    return validateProfessionalInfo(data.professional);
  });

  protected readonly isCertificateComplete = computed<boolean>(
    () => this.professionalValidation().isValid,
  );

  setLanguage(lang: 'en' | 'bn'): void {
    this.language.set(lang);
  }

  printCertificate(): void {
    if (!this.isCertificateComplete()) {
      return;
    }
    window.print();
  }
}
