import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { canAccessIndividualRevisionForTin } from '../../core/state/account-session.rules';
import { AccountSessionService } from '../../core/state/account-session.service';
import { isIndividualRevisionUnlocked } from '../../core/state/simulated-payment.rules';
import { ShellStateService } from '../../core/state/shell-state.service';
import { loadIndividualRevisionDrafts } from '../individual-return/individual-revised-return.rules';

/**
 * Gates `/revised-return` with strict account-type and taxpayer-TIN scoping:
 * - Company accounts are always redirected to `/home`.
 * - Existing saved revision drafts addressed by `?revision=<key>` open ONLY when the active
 *   account session is allowed to access that draft's taxpayer TIN (matching Individual TIN,
 *   never Company, and never another Individual's TIN).
 * - Fresh revision launches require an active Individual session with a valid 12-digit TIN
 *   AND a submitted Individual Regular original (with immutable snapshot) for that exact TIN + AY.
 */
export const revisionUnlockedGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const shell = inject(ShellStateService);
  const accountSession = inject(AccountSessionService);
  if (typeof window === 'undefined') {
    return router.createUrlTree(['/home']);
  }
  const session = accountSession.session();
  if (session.accountType === 'company') {
    return router.createUrlTree(['/home']);
  }
  const revParam = route.queryParamMap.get('revision');
  if (revParam) {
    const existing = loadIndividualRevisionDrafts(window.localStorage);
    if (Object.hasOwn(existing, revParam)) {
      const draft = existing[revParam];
      if (canAccessIndividualRevisionForTin(session, draft.original.taxpayerTin)) {
        return true;
      }
      return router.createUrlTree(['/home']);
    }
  }
  if (session.accountType !== 'individual') {
    return router.createUrlTree(['/home']);
  }
  const activeTin = accountSession.activeIndividualTin();
  const targetYear = route.queryParamMap.get('year') || shell.selectedAssessmentYear();
  if (activeTin && isIndividualRevisionUnlocked(window.localStorage, targetYear, activeTin)) {
    return true;
  }
  return router.createUrlTree(['/home']);
};
