import {
  AccountSession,
  canAccessIndividualRevisionForTin,
  isValidTwelveDigitTin,
  normalizeSessionTin,
} from './account-session.rules';
import {
  SimulatedSettlementRecord,
  findSubmittedIndividualOriginalByKey,
  isIndividualRevisionUnlocked,
  normalizeTinDigits,
} from './simulated-payment.rules';
import {
  IndividualRevisionDraft,
  loadIndividualRevisionDrafts,
} from '../../features/individual-return/individual-revised-return.rules';

export interface RevisionRouteQueryParams {
  readonly revision?: string | null;
  readonly origKey?: string | null;
  readonly tin?: string | null;
  readonly year?: string | null;
}

export type RevisionRouteAccessDecision =
  | {
      readonly allowed: true;
      readonly mode: 'existing-revision' | 'exact-original' | 'unlocked-year';
      readonly draft?: IndividualRevisionDraft;
      readonly original?: SimulatedSettlementRecord;
    }
  | {
      readonly allowed: false;
      readonly reason: string;
    };

/**
 * Validates access to `/revised-return` for BOTH the route guard and the component consumer
 * (defense-in-depth):
 * - Company accounts are strictly denied.
 * - `?revision=<key>`: must resolve an existing saved revision draft whose taxpayer TIN matches
 *   the active Individual session; any explicit `?tin=` or `?year=` must also match that draft.
 * - `?origKey=<key>`: must resolve an exact locally submitted Individual Regular original with
 *   an immutable snapshot whose `entityId` matches the active Individual TIN (and whose
 *   `assessmentYear` matches `?year=` when provided); any explicit `?tin=` must match active TIN.
 * - Plain `/revised-return`: requires an active Individual session with a valid 12-digit TIN
 *   (matching `?tin=` if provided) and a submitted original for that exact TIN + target AY.
 */
export function evaluateRevisionRouteAccess(
  storage: Pick<Storage, 'getItem'>,
  session: AccountSession | null | undefined,
  params: RevisionRouteQueryParams,
  fallbackYear: string,
): RevisionRouteAccessDecision {
  if (!session || session.accountType === 'company') {
    return { allowed: false, reason: 'Company accounts cannot access Individual Revised Return.' };
  }
  if (session.accountType !== 'individual') {
    return { allowed: false, reason: 'Sign in with an Individual account to access Revised Return.' };
  }

  const activeTin = normalizeSessionTin(session.taxpayerTin);
  if (!isValidTwelveDigitTin(activeTin)) {
    return { allowed: false, reason: 'Confirm a valid 12-digit Individual TIN first.' };
  }

  const tinParamRaw = (params.tin ?? '').trim();
  if (tinParamRaw) {
    const cleanParamTin = normalizeSessionTin(tinParamRaw);
    if (cleanParamTin !== activeTin) {
      return {
        allowed: false,
        reason: 'Requested taxpayer TIN does not match the active Individual session.',
      };
    }
  }

  const yearParam = (params.year ?? '').trim();
  const revParam = (params.revision ?? '').trim();
  if (revParam) {
    const existing = loadIndividualRevisionDrafts(storage);
    if (!Object.hasOwn(existing, revParam)) {
      return { allowed: false, reason: 'Requested revision draft was not found.' };
    }
    const draft = existing[revParam];
    if (!canAccessIndividualRevisionForTin(session, draft.original.taxpayerTin)) {
      return {
        allowed: false,
        reason: 'Requested revision draft belongs to a different taxpayer.',
      };
    }
    if (yearParam && draft.assessmentYear !== yearParam) {
      return {
        allowed: false,
        reason: 'Requested assessment year does not match the saved revision draft.',
      };
    }
    return { allowed: true, mode: 'existing-revision', draft };
  }

  const origKeyParam = (params.origKey ?? '').trim();
  if (origKeyParam) {
    const orig = findSubmittedIndividualOriginalByKey(storage, origKeyParam);
    if (!orig) {
      return {
        allowed: false,
        reason: 'Requested original return key is not a locally submitted immutable original.',
      };
    }
    if (normalizeTinDigits(orig.entityId) !== activeTin) {
      return {
        allowed: false,
        reason: 'Requested original return belongs to a different taxpayer TIN.',
      };
    }
    if (yearParam && orig.assessmentYear !== yearParam) {
      return {
        allowed: false,
        reason: 'Requested assessment year does not match the submitted original return.',
      };
    }
    return { allowed: true, mode: 'exact-original', original: orig };
  }

  const targetYear = yearParam || fallbackYear;
  if (isIndividualRevisionUnlocked(storage, targetYear, activeTin)) {
    return { allowed: true, mode: 'unlocked-year' };
  }
  return {
    allowed: false,
    reason: 'No submitted Individual Regular original exists for this taxpayer and assessment year.',
  };
}
