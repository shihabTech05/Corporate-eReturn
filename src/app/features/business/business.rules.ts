import {
  BUSINESS_CATEGORIES,
  BusinessCategory,
  BusinessFormInput,
  BusinessRecord,
  BusinessValidationResult,
} from './business.models';

/**
 * Pure validation & filtering rules for Manage Business.
 */
export function validateBusinessForm(
  input: BusinessFormInput,
  existingBusinesses: readonly BusinessRecord[],
  editingBusinessId: string | null = null
): BusinessValidationResult {
  const trimmedName = input.name.trim();
  let nameError: string | null = null;

  if (!trimmedName) {
    nameError = 'Business name is required.';
  } else if (trimmedName.length < 2) {
    nameError = 'Business name must be at least 2 characters.';
  } else {
    const normalized = trimmedName.toLowerCase();
    const duplicate = existingBusinesses.find(
      (item) => item.id !== editingBusinessId && item.name.trim().toLowerCase() === normalized
    );
    if (duplicate) {
      nameError = `A business named "${duplicate.name}" already exists. Enter a unique business name.`;
    }
  }

  const validCategories = input.categories.filter((cat): cat is BusinessCategory =>
    BUSINESS_CATEGORIES.includes(cat)
  );
  const categoriesError =
    validCategories.length === 0 ? 'Select at least one business category.' : null;

  const trimmedDate = input.financialYearEnd.trim();
  const dateError = /^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)
    ? null
    : 'Select a valid financial year end date.';

  return {
    isValid: !nameError && !categoriesError && !dateError,
    errors: {
      name: nameError,
      categories: categoriesError,
      financialYearEnd: dateError,
    },
  };
}

export function filterBusinesses(
  businesses: readonly BusinessRecord[],
  query: string,
  categoryFilter: BusinessCategory | 'all' = 'all'
): readonly BusinessRecord[] {
  const normalizedQuery = query.trim().toLowerCase();

  return businesses.filter((business) => {
    const matchesCategory =
      categoryFilter === 'all' || business.categories.includes(categoryFilter);
    if (!matchesCategory) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const inName = business.name.toLowerCase().includes(normalizedQuery);
    const inCategories = business.categories.some((cat) =>
      cat.toLowerCase().includes(normalizedQuery)
    );
    return inName || inCategories;
  });
}

export function resolveActiveBusinessAfterDelete(
  remainingBusinesses: readonly BusinessRecord[],
  deletedId: string,
  currentActiveId: string | null
): string | null {
  if (remainingBusinesses.length === 0) {
    return null;
  }
  if (currentActiveId && currentActiveId !== deletedId) {
    const stillExists = remainingBusinesses.some((b) => b.id === currentActiveId);
    if (stillExists) {
      return currentActiveId;
    }
  }
  return remainingBusinesses[0]?.id ?? null;
}

export interface BusinessAuditStartDestination {
  readonly path: '/regular-return' | '/audited-accounts';
  readonly queryParams: Readonly<Record<string, string>>;
}

/**
 * Resolves the next step when a user starts Audited Accounts from a single business card
 * in the Businesses list or during the Audited Accounts business-selection flow.
 * Always routes through Audit Start (Tax Assessment) when assessment is incomplete or
 * when entered via the guided Audited Accounts selection flow.
 */
export function resolveBusinessAuditStartDestination(
  assessmentReady: boolean,
  auditSelectionFlow: boolean,
): BusinessAuditStartDestination {
  if (!assessmentReady) {
    return { path: '/regular-return', queryParams: { start: 'assessment' } };
  }
  if (auditSelectionFlow) {
    return { path: '/regular-return', queryParams: {} };
  }
  return { path: '/audited-accounts', queryParams: {} };
}

