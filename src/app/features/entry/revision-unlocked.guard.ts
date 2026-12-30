import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AccountSessionService } from '../../core/state/account-session.service';
import { evaluateRevisionRouteAccess } from '../../core/state/revision-access.rules';
import { ShellStateService } from '../../core/state/shell-state.service';

/**
 * Gates `/revised-return` with strict account-type, taxpayer-TIN, AY, and exact-origKey scoping:
 * - Company and unknown sessions are redirected to `/home`.
 * - `?revision=<key>` opens ONLY when the saved draft belongs to the active Individual TIN
 *   and agrees with any explicit `?tin=` / `?year=` parameters.
 * - `?origKey=<key>` opens ONLY when the exact settlement key resolves to a locally submitted
 *   Individual Regular original with an immutable snapshot belonging to the active Individual TIN
 *   and matching `?year=` (if provided).
 * - Plain `/revised-return` requires a submitted Individual Regular original for the active TIN + AY.
 */
export const revisionUnlockedGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const shell = inject(ShellStateService);
  const accountSession = inject(AccountSessionService);
  if (typeof window === 'undefined') {
    return router.createUrlTree(['/home']);
  }
  const decision = evaluateRevisionRouteAccess(
    window.localStorage,
    accountSession.session(),
    {
      revision: route.queryParamMap.get('revision'),
      origKey: route.queryParamMap.get('origKey'),
      tin: route.queryParamMap.get('tin'),
      year: route.queryParamMap.get('year'),
    },
    shell.selectedAssessmentYear(),
  );
  return decision.allowed ? true : router.createUrlTree(['/home']);
};
