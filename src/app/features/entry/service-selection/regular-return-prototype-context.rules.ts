export const REGULAR_RETURN_CONTEXT_HANDOFF_KEY = 'corporate-ereturn-context-handoff-v1';

export interface RegularReturnPrototypeBusinessContext {
  readonly id: string;
  readonly name: string;
  readonly categories: readonly string[];
  readonly financialYearEnd: string;
  readonly statementBasis: string;
}

export interface RegularReturnPrototypeContextHandoff {
  readonly version: 1;
  readonly createdAt: number;
  readonly assessmentYear: string;
  readonly business: RegularReturnPrototypeBusinessContext;
}

export function buildRegularReturnPrototypeContextHandoff(
  business: RegularReturnPrototypeBusinessContext,
  assessmentYear: string,
  createdAt = Date.now(),
): RegularReturnPrototypeContextHandoff | null {
  const validYear = /^\d{4}-\d{4}$/.test(assessmentYear) &&
    Number(assessmentYear.slice(5)) === Number(assessmentYear.slice(0, 4)) + 1;
  const parsedDate = new Date(`${business.financialYearEnd}T00:00:00Z`);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(business.financialYearEnd) &&
    !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === business.financialYearEnd;
  if (
    !business.id.trim() || !business.name.trim() || !business.categories.length ||
    business.categories.some((category) => !category.trim()) || !validDate ||
    !business.statementBasis.trim() || !validYear || !Number.isFinite(createdAt)
  ) {
    return null;
  }
  return {
    version: 1,
    createdAt,
    assessmentYear,
    business: {
      id: business.id.trim(),
      name: business.name.trim(),
      categories: business.categories.map((category) => category.trim()),
      financialYearEnd: business.financialYearEnd,
      statementBasis: business.statementBasis.trim(),
    },
  };
}

export function writeRegularReturnPrototypeContextHandoff(
  storage: Pick<Storage, 'setItem'>,
  business: RegularReturnPrototypeBusinessContext,
  assessmentYear: string,
  createdAt = Date.now(),
): boolean {
  const handoff = buildRegularReturnPrototypeContextHandoff(business, assessmentYear, createdAt);
  if (!handoff) {
    return false;
  }
  try {
    storage.setItem(REGULAR_RETURN_CONTEXT_HANDOFF_KEY, JSON.stringify(handoff));
    return true;
  } catch {
    return false;
  }
}
