import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import {
  DataViewState,
  FinancialTableGroup,
  FinancialTableRow,
} from '../../../core/models/ui.models';
import { BdCurrencyPipe } from '../../pipes/bd-currency.pipe';
import { AppButtonComponent } from '../app-button/app-button.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { ValidationMessageComponent } from '../validation-message/validation-message.component';

@Component({
  selector: 'er-data-table',
  standalone: true,
  imports: [
    CommonModule,
    BdCurrencyPipe,
    AppButtonComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    ValidationMessageComponent,
  ],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
})
export class DataTableComponent implements OnChanges {
  @Input({ required: true }) sectionTitle = '';
  @Input() currentPeriodLabel = '30 JUN 2026';
  @Input() priorPeriodLabel = '01 JUL 2025';
  @Input() groups: readonly FinancialTableGroup[] = [];
  @Input() grandTotalLabel = '';
  @Input() grandTotalCurrent = 0;
  @Input() grandTotalPrior = 0;
  @Input() state: DataViewState = 'ready';
  @Input() errorMessage = 'Unable to load financial statement rows.';
  @Input() emptyTitle = 'No account heads configured';
  @Input() emptyDescription = 'Use Manage Fields to add account heads and comparative figures to this statement section.';

  @Output() rowInspect = new EventEmitter<FinancialTableRow>();
  @Output() manageFieldsClicked = new EventEmitter<FinancialTableGroup>();
  @Output() retryClicked = new EventEmitter<void>();
  @Output() emptyActionClicked = new EventEmitter<void>();

  protected expandedGroupIds = new Set<string>();
  protected readonly skeletonRows = [1, 2, 3, 4];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['groups']) {
      for (const group of this.groups) {
        if (group.expandedByDefault !== false) {
          this.expandedGroupIds.add(group.id);
        }
      }
    }
  }

  isGroupExpanded(groupId: string): boolean {
    return this.expandedGroupIds.has(groupId);
  }

  toggleGroup(groupId: string): void {
    if (this.expandedGroupIds.has(groupId)) {
      this.expandedGroupIds.delete(groupId);
    } else {
      this.expandedGroupIds.add(groupId);
    }
  }
}
