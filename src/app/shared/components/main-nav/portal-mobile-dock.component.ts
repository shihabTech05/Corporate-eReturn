import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, ViewChild, inject } from '@angular/core';
import { PortalAccountType } from '../../../core/state/account-session.rules';
import { LanguageService } from '../../../core/state/language.service';
import { DockNavItem, DockNavTarget, ReturnMenuChoice, resolveDockItems } from './main-nav.rules';
import { PortalReturnActionComponent } from './portal-return-action.component';

@Component({
  selector: 'er-portal-mobile-dock',
  standalone: true,
  imports: [CommonModule, PortalReturnActionComponent],
  template: `
    <nav class="er-mobile-dock" aria-label="Quick navigation dock">
      <div class="er-dock-capsule">
        @for (item of dockItems; track item.target) {
          @let active = activeId === item.activeId;
          <button
            type="button"
            class="er-dock-item"
            [class.is-active]="active"
            [attr.aria-current]="active ? 'page' : null"
            [attr.aria-label]="item.ariaLabelKey ? i18n.t(item.ariaLabelKey) : null"
            [attr.title]="item.ariaLabelKey ? i18n.t(item.ariaLabelKey) : null"
            (click)="dockSelected.emit(item.target)"
          >
            <span class="er-dock-icon-wrap" [class.is-active]="active" aria-hidden="true">
              <i class="bi" [class]="item.icon"></i>
            </span>
            <span class="er-dock-label">{{ i18n.t(item.labelKey) }}</span>
          </button>
        }
      </div>

      <er-portal-return-action
        #returnAction
        variant="dock"
        [accountType]="accountType"
        [hasSubmittedOriginal]="hasSubmittedOriginal"
        (choiceSelected)="returnChoiceSelected.emit($event)"
      />
    </nav>
  `,
  styles: `
    :host {
      display: none;
    }

    @media (max-width: 1023.98px) {
      :host {
        display: block;
      }

      .er-mobile-dock {
        position: fixed;
        left: 0.625rem;
        right: 0.625rem;
        bottom: max(0.75rem, env(safe-area-inset-bottom, 0px));
        z-index: var(--er-z-sticky-bar);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.4375rem;
        padding: 0;
        background: transparent;
        border: 0;
        box-shadow: none;
        pointer-events: none;
      }

      .er-dock-capsule {
        pointer-events: auto;
        flex: 1 1 auto;
        min-width: 0;
        max-width: 32rem;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        border: 1px solid rgba(20, 93, 160, 0.14);
        border-radius: 1.25rem;
        padding: 0.3125rem;
        display: grid;
        grid-template-columns: minmax(0, 0.85fr) minmax(0, 0.95fr) minmax(0, 1.35fr);
        gap: 0.25rem;
        box-shadow:
          0 12px 28px -6px rgba(15, 23, 42, 0.15),
          0 2px 6px rgba(20, 93, 160, 0.06);
      }

      .er-dock-item {
        appearance: none;
        border: 0;
        background: transparent;
        color: var(--er-ink-muted);
        min-height: 3.125rem;
        padding: 0.3125rem 0.25rem;
        border-radius: 0.9375rem;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.25rem;
        font-size: 0.72rem;
        font-weight: var(--er-fw-regular);
        line-height: 1.15;
        cursor: pointer;
        transition: background-color 0.14s ease, color 0.14s ease, transform 0.12s ease;

        &.is-active {
          background: linear-gradient(180deg, rgba(20, 93, 160, 0.1) 0%, rgba(20, 93, 160, 0.04) 100%);
          color: var(--er-primary-dark);
          font-weight: var(--er-fw-semibold);
        }

        &:active {
          transform: scale(0.95);
        }
      }

      .er-dock-icon-wrap {
        width: 1.875rem;
        height: 1.5rem;
        border-radius: 0.4375rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1rem;
        line-height: 1;
        transition: background-color 0.14s ease, color 0.14s ease;

        &.is-active {
          background: var(--er-primary);
          color: var(--er-ink-inverse);
          box-shadow: 0 3px 8px -2px rgba(20, 93, 160, 0.35);
        }
      }

      .er-dock-label {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    @media (min-width: 761px) and (max-width: 1023.98px) {
      .er-mobile-dock {
        justify-content: center;
        gap: 0.625rem;
      }
    }
  `,
})
export class PortalMobileDockComponent {
  protected readonly i18n = inject(LanguageService);

  @ViewChild('returnAction') returnAction?: PortalReturnActionComponent;

  @Input() activeId = '';
  @Input() accountType: PortalAccountType = 'unknown';
  @Input() hasSubmittedOriginal = false;

  @Output() dockSelected = new EventEmitter<DockNavTarget>();
  @Output() returnChoiceSelected = new EventEmitter<ReturnMenuChoice>();

  protected get dockItems(): readonly DockNavItem[] {
    return resolveDockItems(this.accountType);
  }

  closeMenu(): void {
    this.returnAction?.closeMenu();
  }
}
