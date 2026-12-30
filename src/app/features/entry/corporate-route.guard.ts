import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AccountSessionService } from '../../core/state/account-session.service';
import { ToastService } from '../../core/state/toast.service';

/**
 * Prevents an active Individual account session from landing directly on Corporate-only
 * workspaces (`/businesses`, `/audited-accounts`, `/income-computation`, `/regular-return`).
 * Allows `company` sessions as well as legacy `unknown` sessions (direct bookmarks / tests).
 */
export const corporateRouteGuard: CanActivateFn = () => {
  const accountSession = inject(AccountSessionService);
  if (!accountSession.isIndividual()) {
    return true;
  }
  inject(ToastService).show(
    'Corporate-only workspace',
    'info',
    'Switch to a Company account to access corporate Audited Accounts, Manage Business, or Income Computation.',
  );
  return inject(Router).createUrlTree(['/home']);
};
