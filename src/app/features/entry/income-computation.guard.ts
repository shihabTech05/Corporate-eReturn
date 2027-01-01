import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AccountSessionService } from '../../core/state/account-session.service';
import { ShellStateService } from '../../core/state/shell-state.service';
import { BusinessStateService } from '../business/business-state.service';
import { isAssessmentReady } from './assessment-flow.rules';

/**
 * Allows active Individual sessions to open `/income-computation` directly in their
 * own account-scoped view (no corporate business switch or payment required), while
 * preserving the full business & tax-assessment gate for Company / legacy sessions.
 */
export const incomeComputationGuard: CanActivateFn = () => {
  const accountSession = inject(AccountSessionService);
  if (accountSession.isIndividual()) {
    return true;
  }

  const business = inject(BusinessStateService).selectedBusiness();
  const shell = inject(ShellStateService);
  const router = inject(Router);
  if (!business) {
    return router.createUrlTree(['/businesses']);
  }
  if (isAssessmentReady(shell.getAssessmentDraft(business.id))) {
    return true;
  }
  return router.createUrlTree(['/regular-return'], { queryParams: { start: 'assessment' } });
};
