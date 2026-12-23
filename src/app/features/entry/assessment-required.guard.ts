import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ShellStateService } from '../../core/state/shell-state.service';
import { BusinessStateService } from '../business/business-state.service';
import { isAssessmentReady } from './assessment-flow.rules';

export const assessmentRequiredGuard: CanActivateFn = () => {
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
