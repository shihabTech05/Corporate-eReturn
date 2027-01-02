import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PageHeaderComponent } from '../page-header/page-header.component';
import { TabNavComponent } from '../tab-nav/tab-nav.component';
import {
  PageFrameTabItem,
  resolveActivePageTabId,
  toWorkspaceTabItems,
} from './page-frame.rules';

/**
 * Unified system page structure matching the canonical portal rhythm:
 * 1. Page title (h1) + optional subtitle & [page-actions] directly on canvas
 * 2. Optional standalone segmented white tab strip card
 * 3. Optional [page-summary] & [page-notice] slots
 * 4. Main content (typically er-record-register with detached toolbar + rows)
 *
 * Intentionally width-agnostic so it fills whichever shell container hosts it.
 */
@Component({
  selector: 'er-page-frame',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, TabNavComponent],
  template: `
    <div class="er-page-frame">
      @if (title) {
        <er-page-header
          [title]="title"
          [subtitle]="subtitle"
          [eyebrow]="eyebrow"
          [flushBottom]="true"
        >
          <ng-content select="[page-actions]" page-actions></ng-content>
        </er-page-header>
      }

      <ng-content select="[page-after-header]"></ng-content>

      @if (tabs.length > 0) {
        <div class="er-page-frame-tabs">
          <er-tab-nav
            [tabs]="workspaceTabs"
            [activeTabId]="resolvedActiveTabId"
            [ariaLabel]="tabsAriaLabel"
            variant="register"
            [mobileSelectId]="tabsMobileSelectId"
            (tabSelected)="onTabSelected($event)"
          />
        </div>
      }

      <ng-content select="[page-summary]"></ng-content>
      <ng-content select="[page-notice]"></ng-content>

      <div class="er-page-frame-body">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        min-width: 0;
      }

      .er-page-frame {
        display: flex;
        flex-direction: column;
        gap: clamp(0.875rem, 1.35vw, 1.125rem);
        width: 100%;
        min-width: 0;
      }

      .er-page-frame-tabs {
        width: 100%;
        min-width: 0;
      }

      .er-page-frame-body {
        display: flex;
        flex-direction: column;
        gap: clamp(0.75rem, 1.1vw, 0.9375rem);
        width: 100%;
        min-width: 0;
      }
    `,
  ],
})
export class PageFrameComponent {
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() eyebrow = '';
  @Input() tabs: readonly PageFrameTabItem[] = [];
  @Input() activeTabId = '';
  @Input() tabsAriaLabel = 'Page sections';
  @Input() tabsMobileSelectId = 'er-page-frame-tab-select';

  @Output() tabChange = new EventEmitter<string>();

  get workspaceTabs() {
    return toWorkspaceTabItems(this.tabs);
  }

  get resolvedActiveTabId(): string {
    return resolveActivePageTabId(this.tabs, this.activeTabId);
  }

  onTabSelected(tabId: string): void {
    if (tabId !== this.resolvedActiveTabId) {
      this.tabChange.emit(tabId);
    }
  }
}
