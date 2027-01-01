import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, Output, signal } from '@angular/core';
import { AccountSessionService } from '../../../core/state/account-session.service';
import { ShellStateService } from '../../../core/state/shell-state.service';
import { resolveEffectiveIncomePeriod } from '../../../core/state/workspace-slice.rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ValidationMessageComponent } from '../../../shared/components/validation-message/validation-message.component';
import { BdCurrencyPipe } from '../../../shared/pipes/bd-currency.pipe';
import { BusinessStateService } from '../../business/business-state.service';
import { IncomeComputationStateService } from '../income-computation-state.service';
import { deriveCertificatePeriods } from '../income-computation.rules';

@Component({
  selector: 'er-appendix-10-certificate',
  standalone: true,
  imports: [
    CommonModule,
    AppButtonComponent,
    BdCurrencyPipe,
    EmptyStateComponent,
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
      const effective = resolveEffectiveIncomePeriod(ay, undefined, null);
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

  setLanguage(lang: 'en' | 'bn'): void {
    this.language.set(lang);
  }

  printCertificate(): void {
    window.print();
  }
}
