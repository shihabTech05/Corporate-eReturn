export type StatusVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'quiet'
  | 'destructive'
  | 'destructive-outline';

export type ButtonSize = 'xl' | 'md';

export interface SidebarNavItem {
  readonly id: string;
  readonly label: string;
  readonly shortLabel?: string;
  readonly icon: string;
  readonly route?: string;
  readonly badge?: string;
  readonly badgeCount?: number;
  readonly disabled?: boolean;
  readonly disabledReason?: string;
  readonly children?: readonly SidebarNavItem[];
}

export interface WorkspaceTabItem {
  readonly id: string;
  readonly label: string;
  readonly shortLabel?: string;
  readonly badge?: string;
  readonly status?: StatusVariant;
  readonly disabled?: boolean;
  readonly disabledReason?: string;
}

export interface ToastMessage {
  readonly id: string;
  readonly variant: StatusVariant;
  readonly title: string;
  readonly detail?: string;
}

export interface FinancialTableColumn {
  readonly key: string;
  readonly label: string;
  readonly align?: 'left' | 'center' | 'right';
  readonly isNumeric?: boolean;
  readonly width?: string;
}

export interface FinancialTableRow {
  readonly id: string;
  readonly label: string;
  readonly noteNumber?: string | null;
  readonly isComputedParent?: boolean;
  readonly isSubtotal?: boolean;
  readonly isGrandTotal?: boolean;
  readonly currentAmount: number;
  readonly priorAmount: number;
  readonly status?: StatusVariant;
  readonly statusLabel?: string;
  readonly helperText?: string;
}

export interface FinancialTableGroup {
  readonly id: string;
  readonly title: string;
  readonly sectionTotalLabel: string;
  readonly currentTotal: number;
  readonly priorTotal: number;
  readonly expandedByDefault?: boolean;
  readonly canManageFields?: boolean;
  readonly rows: readonly FinancialTableRow[];
}

export type DataViewState = 'ready' | 'loading' | 'empty' | 'error';

export interface StepNavigationConfig {
  readonly currentStep: number;
  readonly totalSteps: number;
  readonly currentStepLabel: string;
  readonly previousLabel?: string;
  readonly nextLabel?: string;
  readonly canGoPrevious: boolean;
  readonly canGoNext: boolean;
  readonly isSavingDraft?: boolean;
  readonly lastSavedLabel?: string | null;
}

export interface ConfirmDialogConfig {
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel?: string;
  readonly variant?: 'primary' | 'destructive';
}
