import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'er-portal-nav-rail',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="er-nav-rail"
      [class.er-nav-rail--sidebar]="variant === 'sidebar'"
      [class.er-nav-rail--drawer]="variant === 'drawer'"
    >
      <div class="er-nav-rail-brand">
        <ng-content select="[nav-brand]"></ng-content>
      </div>

      <div class="er-nav-rail-action">
        <ng-content select="[nav-action]"></ng-content>
      </div>

      <div class="er-nav-rail-body">
        <ng-content select="[nav-list]"></ng-content>
      </div>

      <div class="er-nav-rail-footer">
        <ng-content select="[nav-utility]"></ng-content>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-height: 0;
      width: 100%;
    }

    .er-nav-rail {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-height: 0;
      width: 100%;
      position: relative;
      overflow: visible;
    }

    .er-nav-rail--sidebar {
      background:
        radial-gradient(130% 42% at 50% 0%, rgba(20, 93, 160, 0.075) 0%, rgba(20, 93, 160, 0) 72%),
        linear-gradient(180deg, #ffffff 0%, #f9fbfe 100%);
      border: 1px solid rgba(20, 93, 160, 0.13);
      border-radius: var(--er-radius-lg);
      padding: 0.75rem;
      gap: 0.75rem;
      box-shadow:
        0 14px 34px -16px rgba(15, 23, 42, 0.11),
        0 2px 6px rgba(20, 93, 160, 0.04);
    }

    .er-nav-rail--drawer {
      background: var(--er-bg-surface);
      padding: 0;
      gap: 0;
    }

    .er-nav-rail-brand {
      flex-shrink: 0;
    }

    .er-nav-rail-action {
      flex-shrink: 0;
    }

    .er-nav-rail-body {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }

    .er-nav-rail--drawer .er-nav-rail-body {
      overflow-y: auto;
    }

    .er-nav-rail-footer {
      flex-shrink: 0;
      margin-top: auto;
    }
  `,
})
export class PortalNavRailComponent {
  @Input() variant: 'sidebar' | 'drawer' = 'sidebar';
}
