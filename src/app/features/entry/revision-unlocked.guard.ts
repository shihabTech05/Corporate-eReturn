import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isIndividualRevisionUnlocked } from '../../core/state/simulated-payment.rules';
import { ShellStateService } from '../../core/state/shell-state.service';
import { loadIndividualRevisionDrafts } from '../individual-return/individual-revised-return.rules';

/**
 * Gates `/revised-return` so fresh revision launches only open after an Individual Regular
 * return for the active assessment year completes simulated settlement (or zero-due) AND
 * explicit simulated local submission with an immutable original snapshot.
 * Existing saved revision drafts addressed directly by `?revision=<key>` remain readable.
 */
export const revisionUnlockedGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const shell = inject(ShellStateService);
  if (typeof window === 'undefined') {
    return router.createUrlTree(['/home']);
  }
  const revParam = route.queryParamMap.get('revision');
  if (revParam) {
    const existing = loadIndividualRevisionDrafts(window.localStorage);
    if (Object.hasOwn(existing, revParam)) {
      return true;
    }
  }
  if (isIndividualRevisionUnlocked(window.localStorage, shell.selectedAssessmentYear())) {
    return true;
  }
  return router.createUrlTree(['/home']);
};
