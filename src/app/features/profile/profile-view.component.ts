import { CommonModule } from '@angular/common';
import { Component, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AccountSessionService } from '../../core/state/account-session.service';
import { LanguageService } from '../../core/state/language.service';
import { ProfileValidationErrors } from '../../core/state/profile.rules';
import { ProfileService } from '../../core/state/profile.service';
import { ToastService } from '../../core/state/toast.service';
import { BusinessStateService } from '../business/business-state.service';
import { AppButtonComponent } from '../../shared/components/app-button/app-button.component';
import { DetailDrawerComponent } from '../../shared/components/detail-drawer/detail-drawer.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { resolveNavInitials } from '../../shared/components/main-nav/main-nav.rules';
import {
  ProfileDetailRow,
  buildProfileDownloadContent,
  resolveProfileViewData,
} from './profile-display.rules';

@Component({
  selector: 'er-profile-view',
  standalone: true,
  imports: [CommonModule, FormsModule, AppButtonComponent, DetailDrawerComponent, FormFieldComponent],
  template: `
    <section class="er-tp-page" aria-labelledby="er-profile-heading">
      <div class="er-tp-head">
        <h1 id="er-profile-heading" class="er-tp-title mb-0">
          {{ viewData().pageTitle }}
        </h1>
      </div>

      <!-- Hero Identity + TIN + Summary Strip -->
      <section class="er-tp-card er-tp-hero" aria-label="Account identity and tax office summary">
        <div class="er-tp-hero-top">
          <div class="er-tp-identity min-w-0">
            <div class="er-tp-avatar" aria-hidden="true">{{ avatarInitials() }}</div>
            <div class="min-w-0">
              <div class="er-tp-kicker">{{ viewData().accountKicker }}</div>
              <div class="er-tp-name text-truncate">{{ viewData().displayName }}</div>
            </div>
          </div>

          <div class="er-tp-hero-actions">
            <button
              type="button"
              class="er-tp-icon-btn"
              [attr.aria-label]="viewData().editLabel"
              [attr.title]="viewData().editLabel"
              data-er-profile-edit
              (click)="openEditDrawer()"
            >
              <i class="fi fi-rr-edit" aria-hidden="true"></i>
            </button>

            <button
              type="button"
              class="er-tp-download-btn"
              data-er-profile-download
              (click)="downloadProfile()"
            >
              <i class="fi fi-rr-download" aria-hidden="true"></i>
              <span>{{ viewData().downloadLabel }}</span>
            </button>
          </div>
        </div>

        <div class="er-tp-tin-band">
          <div class="er-tp-field-label">{{ viewData().tinLabel }}</div>
          <div class="er-tp-tin-row">
            @if (accountSession.isIndividual()) {
              <span class="er-tp-tin-value er-tabular" data-er-profile-individual-tin>
                {{ isRevealed('tin') ? viewData().tinFullFormatted : viewData().tinMasked }}
              </span>
            } @else {
              <span class="er-tp-tin-value er-tabular" data-er-profile-company-tin>
                {{ isRevealed('tin') ? viewData().tinFullFormatted : viewData().tinMasked }}
              </span>
            }

            @if (viewData().hasTin) {
              <div class="er-tp-inline-actions">
                <button
                  type="button"
                  class="er-tp-micro-btn"
                  [attr.aria-label]="(isRevealed('tin') ? viewData().hideAriaPrefix : viewData().revealAriaPrefix) + ' ' + viewData().tinLabel"
                  [attr.aria-pressed]="isRevealed('tin')"
                  data-er-toggle-tin
                  (click)="toggleReveal('tin')"
                >
                  <i [class]="'fi ' + (isRevealed('tin') ? 'fi-rr-eye-crossed' : 'fi-rr-eye')" aria-hidden="true"></i>
                </button>
                <button
                  type="button"
                  class="er-tp-micro-btn"
                  [attr.aria-label]="viewData().copyAriaPrefix + ' ' + viewData().tinLabel"
                  data-er-copy-tin
                  (click)="copyValue('tin', viewData().tinRaw, viewData().tinLabel)"
                >
                  <i [class]="'fi ' + (copiedKey() === 'tin' ? 'fi-rr-check' : 'fi-rr-copy')" aria-hidden="true"></i>
                </button>
              </div>
            }
          </div>
        </div>

        <div class="er-tp-summary-strip">
          @for (cell of viewData().summaryCells; track cell.label) {
            <div class="er-tp-summary-cell">
              <div class="er-tp-summary-label">{{ cell.label }}</div>
              <div class="er-tp-summary-value" [class.er-tabular]="cell.tabular">{{ cell.value }}</div>
            </div>
          }
        </div>
      </section>

      <!-- Middle Two-Column Details -->
      <div class="er-tp-mid-grid">
        <section class="er-tp-card er-tp-section-card" aria-labelledby="er-tp-personal-heading">
          <h2 id="er-tp-personal-heading" class="er-tp-section-title">
            {{ viewData().personalHeading }}
          </h2>
          <dl class="er-tp-dl mb-0">
            @for (row of viewData().personalRows; track row.id) {
              <div class="er-tp-dl-row">
                <dt class="er-tp-dl-term">{{ row.label }}</dt>
                <dd class="er-tp-dl-desc mb-0" [class.er-tabular]="row.tabular">{{ row.value }}</dd>
              </div>
            }
          </dl>
        </section>

        <section class="er-tp-card er-tp-section-card" aria-labelledby="er-tp-contact-heading">
          <h2 id="er-tp-contact-heading" class="er-tp-section-title">
            {{ viewData().contactHeading }}
          </h2>
          <dl class="er-tp-dl mb-0">
            @for (row of viewData().contactRows; track row.id) {
              <div class="er-tp-dl-row">
                <dt class="er-tp-dl-term">{{ row.label }}</dt>
                <dd class="er-tp-dl-desc mb-0">
                  <span
                    class="er-tp-value-wrap"
                    [class.er-tabular]="row.tabular"
                    [class.er-tp-value-muted]="!row.revealable && (row.id === 'mobile' || row.id === 'email')"
                  >
                    <span>{{ displayRowValue(row) }}</span>
                    @if (row.revealable) {
                      <span class="er-tp-inline-actions">
                        <button
                          type="button"
                          class="er-tp-micro-btn"
                          [attr.aria-label]="(isRevealed(row.id) ? viewData().hideAriaPrefix : viewData().revealAriaPrefix) + ' ' + row.label"
                          [attr.aria-pressed]="isRevealed(row.id)"
                          [attr.data-er-toggle]="row.id"
                          (click)="toggleReveal(row.id)"
                        >
                          <i [class]="'fi ' + (isRevealed(row.id) ? 'fi-rr-eye-crossed' : 'fi-rr-eye')" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          class="er-tp-micro-btn"
                          [attr.aria-label]="viewData().copyAriaPrefix + ' ' + row.label"
                          [attr.data-er-copy]="row.id"
                          (click)="copyValue(row.id, row.copyValue || row.value, row.label)"
                        >
                          <i [class]="'fi ' + (copiedKey() === row.id ? 'fi-rr-check' : 'fi-rr-copy')" aria-hidden="true"></i>
                        </button>
                      </span>
                    }
                  </span>
                </dd>
              </div>
            }
          </dl>
        </section>
      </div>

      <!-- Bottom Full-Width Certificate Details -->
      <section class="er-tp-card er-tp-section-card" aria-labelledby="er-tp-certificate-heading">
        <h2 id="er-tp-certificate-heading" class="er-tp-section-title">
          {{ viewData().certificateHeading }}
        </h2>
        <dl class="er-tp-dl er-tp-dl--wide mb-0">
          @for (row of viewData().certificateRows; track row.id) {
            <div class="er-tp-dl-row er-tp-dl-row--wide">
              <dt class="er-tp-dl-term">{{ row.label }}</dt>
              <dd class="er-tp-dl-desc mb-0">
                <span class="er-tp-value-wrap" [class.er-tabular]="row.tabular">
                  <span>{{ displayRowValue(row) }}</span>
                  @if (row.revealable) {
                    <span class="er-tp-inline-actions">
                      <button
                        type="button"
                        class="er-tp-micro-btn"
                        [attr.aria-label]="(isRevealed(row.id) ? viewData().hideAriaPrefix : viewData().revealAriaPrefix) + ' ' + row.label"
                        [attr.aria-pressed]="isRevealed(row.id)"
                        [attr.data-er-toggle]="row.id"
                        (click)="toggleReveal(row.id)"
                      >
                        <i [class]="'fi ' + (isRevealed(row.id) ? 'fi-rr-eye-crossed' : 'fi-rr-eye')" aria-hidden="true"></i>
                      </button>
                      <button
                        type="button"
                        class="er-tp-micro-btn"
                        [attr.aria-label]="viewData().copyAriaPrefix + ' ' + row.label"
                        [attr.data-er-copy]="row.id"
                        (click)="copyValue(row.id, row.copyValue || row.value, row.label)"
                      >
                        <i [class]="'fi ' + (copiedKey() === row.id ? 'fi-rr-check' : 'fi-rr-copy')" aria-hidden="true"></i>
                      </button>
                    </span>
                  }
                </span>
              </dd>
            </div>
          }
        </dl>
      </section>
    </section>

    <!-- Slide-over Edit Profile Drawer (preserves full validation & readonly Individual TIN lock) -->
    <er-detail-drawer
      [open]="editDrawerOpen()"
      [title]="i18n.isBangla() ? 'প্রোফাইল সম্পাদনা' : 'Edit profile details'"
      [subtitle]="i18n.isBangla() ? 'আপনার যোগাযোগ ও কর অফিসের তথ্য হালনাগাদ করুন' : 'Update your contact details and tax office information'"
      presentation="drawer"
      size="md"
      [contentWidthHint]="520"
      resizeKey="profile-edit"
      (closed)="closeEditDrawer()"
    >
      <form id="er-profile-edit-form" class="er-edit-form" (ngSubmit)="saveProfile()" novalidate>
        <er-form-field
          [label]="i18n.t('profile.displayName')"
          controlId="profile-display-name"
          [required]="true"
          [error]="errors().displayName ?? null"
        >
          <input
            id="profile-display-name"
            name="displayName"
            type="text"
            class="form-control"
            [(ngModel)]="draftName"
            [class.is-invalid]="!!errors().displayName"
            [attr.aria-invalid]="!!errors().displayName"
            [attr.aria-describedby]="errors().displayName ? 'profile-display-name-error' : null"
            autocomplete="name"
          />
        </er-form-field>

        @if (!accountSession.isIndividual()) {
          <er-form-field
            [label]="i18n.t('profile.designation')"
            controlId="profile-designation"
            [required]="true"
            [error]="errors().designation ?? null"
          >
            <input
              id="profile-designation"
              name="designation"
              type="text"
              class="form-control"
              [(ngModel)]="draftDesignation"
              [class.is-invalid]="!!errors().designation"
              [attr.aria-invalid]="!!errors().designation"
              [attr.aria-describedby]="errors().designation ? 'profile-designation-error' : null"
              autocomplete="organization-title"
            />
          </er-form-field>
        }

        <er-form-field
          [label]="i18n.t('profile.mobile')"
          controlId="profile-mobile"
          [required]="!accountSession.isIndividual()"
          [showOptionalTag]="accountSession.isIndividual()"
          [hint]="i18n.t('profile.mobileHint')"
          [error]="errors().mobile ?? null"
        >
          <input
            id="profile-mobile"
            name="mobile"
            type="tel"
            class="form-control"
            [(ngModel)]="draftMobile"
            [class.is-invalid]="!!errors().mobile"
            [attr.aria-invalid]="!!errors().mobile"
            [attr.aria-describedby]="errors().mobile ? 'profile-mobile-error' : 'profile-mobile-hint'"
            autocomplete="tel"
          />
        </er-form-field>

        <er-form-field
          [label]="i18n.t('profile.email')"
          controlId="profile-email"
          [required]="!accountSession.isIndividual()"
          [showOptionalTag]="accountSession.isIndividual()"
          [error]="errors().email ?? null"
        >
          <input
            id="profile-email"
            name="email"
            type="email"
            class="form-control"
            [(ngModel)]="draftEmail"
            [class.is-invalid]="!!errors().email"
            [attr.aria-invalid]="!!errors().email"
            [attr.aria-describedby]="errors().email ? 'profile-email-error' : null"
            autocomplete="email"
          />
        </er-form-field>

        <er-form-field
          [label]="i18n.t('profile.etin')"
          controlId="profile-etin"
          [required]="true"
          [hint]="accountSession.isIndividual() && accountSession.activeIndividualTin()
            ? (i18n.isBangla() ? 'সাইন-ইন করা অ্যাকাউন্টের সাথে সংযুক্ত (পরিবর্তনযোগ্য নয়)।' : 'Bound to your signed-in Individual account.')
            : i18n.t('profile.etinHint')"
          [error]="errors().eTin ?? null"
        >
          <input
            id="profile-etin"
            name="eTin"
            type="text"
            inputmode="numeric"
            maxlength="12"
            class="form-control er-tabular"
            [(ngModel)]="draftEtin"
            [readonly]="accountSession.isIndividual() && !!accountSession.activeIndividualTin()"
            [class.is-invalid]="!!errors().eTin"
            [attr.aria-invalid]="!!errors().eTin"
            [attr.aria-readonly]="accountSession.isIndividual() && !!accountSession.activeIndividualTin() ? 'true' : null"
            [attr.aria-describedby]="errors().eTin ? 'profile-etin-error' : 'profile-etin-hint'"
          />
        </er-form-field>

        <er-form-field
          [label]="i18n.t('profile.zone')"
          controlId="profile-zone"
          [showOptionalTag]="true"
        >
          <input
            id="profile-zone"
            name="zone"
            type="text"
            class="form-control"
            [(ngModel)]="draftZone"
          />
        </er-form-field>

        <er-form-field
          [label]="i18n.t('profile.circle')"
          controlId="profile-circle"
          [showOptionalTag]="true"
        >
          <input
            id="profile-circle"
            name="circle"
            type="text"
            class="form-control"
            [(ngModel)]="draftCircle"
          />
        </er-form-field>
      </form>

      <ng-container drawer-footer>
        <er-button
          [label]="i18n.t('profile.reset')"
          variant="secondary"
          size="md"
          (clicked)="resetDraft()"
        />
        <er-button
          type="submit"
          [label]="i18n.t('profile.save')"
          variant="primary"
          size="md"
          icon="fi-rr-check"
          (clicked)="saveProfile()"
        />
      </ng-container>
    </er-detail-drawer>
  `,
  styles: [
    `
      .er-tp-page {
        display: flex;
        flex-direction: column;
        gap: 18px;
        width: 100%;
      }

      .er-tp-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .er-tp-title {
        font-size: var(--er-fs-xl);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        letter-spacing: -0.02em;
        line-height: 1.25;
      }

      .er-tp-card {
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: 14px;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
      }

      /* Hero Identity + TIN + 6-Column Strip */
      .er-tp-hero {
        overflow: hidden;
      }

      .er-tp-hero-top {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 20px 24px;
      }

      .er-tp-identity {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .er-tp-avatar {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        background: var(--er-primary-soft);
        color: var(--er-primary);
        font-size: 1rem;
        font-weight: var(--er-fw-semibold);
        letter-spacing: 0.02em;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .er-tp-kicker {
        font-size: 0.78rem;
        font-weight: var(--er-fw-regular);
        color: var(--er-ink-muted);
        line-height: 1.3;
        margin-bottom: 2px;
      }

      .er-tp-name {
        font-size: 1.2rem;
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        letter-spacing: -0.015em;
        line-height: 1.25;
      }

      .er-tp-hero-actions {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .er-tp-download-btn,
      .er-tp-icon-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        height: 38px;
        border-radius: 9px;
        border: 1px solid var(--er-border);
        background: var(--er-bg-surface);
        color: var(--er-ink-secondary);
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-medium);
        cursor: pointer;
        transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
        white-space: nowrap;

        &:hover {
          background: var(--er-bg-hover);
          border-color: var(--er-border-strong);
          color: var(--er-primary);
        }

        &:focus-visible {
          outline: none;
          box-shadow: var(--er-focus-ring);
        }
      }

      .er-tp-download-btn {
        padding: 0 14px;
      }

      .er-tp-icon-btn {
        width: 38px;
        padding: 0;
      }

      .er-tp-tin-band {
        padding: 18px 24px 20px;
        border-top: 1px solid var(--er-border);
      }

      .er-tp-field-label {
        font-size: 0.78rem;
        font-weight: var(--er-fw-regular);
        color: var(--er-ink-muted);
        margin-bottom: 4px;
      }

      .er-tp-tin-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }

      .er-tp-tin-value {
        font-size: clamp(1.2rem, 1.5vw, 1.4rem);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        letter-spacing: 0.02em;
        line-height: 1.25;
      }

      .er-tp-inline-actions {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }

      .er-tp-micro-btn {
        appearance: none;
        border: 0;
        background: transparent;
        color: var(--er-primary);
        width: 28px;
        height: 28px;
        border-radius: 7px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.9rem;
        cursor: pointer;
        transition: background-color 0.14s ease, color 0.14s ease;

        &:hover {
          background: var(--er-primary-soft);
          color: var(--er-primary-dark);
        }

        &:focus-visible {
          outline: none;
          box-shadow: var(--er-focus-ring);
        }
      }

      .er-tp-summary-strip {
        display: grid;
        grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr) minmax(0, 0.78fr) minmax(0, 1.15fr) minmax(0, 0.92fr) minmax(0, 1.38fr);
        border-top: 1px solid var(--er-border);
      }

      .er-tp-summary-cell {
        padding: 15px 18px;
        min-width: 0;
        border-right: 1px solid var(--er-border);

        &:last-child {
          border-right: 0;
        }
      }

      .er-tp-summary-label {
        font-size: 0.78rem;
        font-weight: var(--er-fw-regular);
        color: var(--er-ink-muted);
        line-height: 1.3;
        margin-bottom: 4px;
      }

      .er-tp-summary-value {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        line-height: 1.35;
        overflow-wrap: break-word;
      }

      /* Middle 2-column grid */
      .er-tp-mid-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 18px;
        align-items: stretch;
      }

      .er-tp-section-card {
        padding: 20px 24px 8px;
        display: flex;
        flex-direction: column;
      }

      .er-tp-section-title {
        font-size: 1.05rem;
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        letter-spacing: -0.01em;
        line-height: 1.3;
        margin: 0 0 12px;
      }

      .er-tp-dl {
        display: flex;
        flex-direction: column;
      }

      .er-tp-dl-row {
        display: grid;
        grid-template-columns: minmax(130px, 42%) minmax(0, 1fr);
        gap: 8px 16px;
        align-items: center;
        padding: 14px 0;
        border-top: 1px solid var(--er-border);
      }

      .er-tp-dl-row--wide {
        grid-template-columns: minmax(180px, 43%) minmax(0, 1fr);
      }

      .er-tp-dl-term {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-regular);
        color: var(--er-ink-muted);
        line-height: 1.4;
        margin: 0;
      }

      .er-tp-dl-desc {
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        line-height: 1.4;
        overflow-wrap: anywhere;
      }

      .er-tp-value-wrap {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .er-tp-value-muted {
        color: var(--er-ink-muted);
        font-weight: var(--er-fw-regular);
      }

      .er-edit-form {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      /* Tablet reflow */
      @media (max-width: 1120px) {
        .er-tp-summary-strip {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .er-tp-summary-cell:nth-child(3n) {
          border-right: 0;
        }

        .er-tp-summary-cell:nth-child(n + 4) {
          border-top: 1px solid var(--er-border);
        }

        .er-tp-mid-grid {
          grid-template-columns: 1fr;
        }
      }

      /* Mobile reflow */
      @media (max-width: 760px) {
        .er-tp-page {
          gap: 14px;
        }

        .er-tp-title {
          font-size: 1.25rem;
        }

        .er-tp-card {
          border-radius: 16px;
        }

        .er-tp-hero-top {
          padding: 16px;
          align-items: flex-start;
        }

        .er-tp-hero-actions {
          width: 100%;
          justify-content: flex-end;
        }

        .er-tp-download-btn {
          flex: 1 1 auto;
          min-height: 42px;
        }

        .er-tp-icon-btn {
          width: 42px;
          height: 42px;
        }

        .er-tp-tin-band {
          padding: 14px 16px 16px;
        }

        .er-tp-summary-strip {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .er-tp-summary-cell {
          padding: 12px 14px;
          border-right: 1px solid var(--er-border) !important;
          border-top: 1px solid var(--er-border);

          &:nth-child(2n) {
            border-right: 0 !important;
          }

          &:nth-child(-n + 2) {
            border-top: 0;
          }
        }

        .er-tp-section-card {
          padding: 16px 16px 6px;
        }

        .er-tp-dl-row,
        .er-tp-dl-row--wide {
          grid-template-columns: 1fr;
          gap: 4px;
          padding: 12px 0;
        }

        .er-tp-micro-btn {
          width: 34px;
          height: 34px;
        }
      }
    `,
  ],
})
export class ProfileViewComponent implements OnDestroy {
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly profileService = inject(ProfileService);
  protected readonly i18n = inject(LanguageService);
  private readonly businesses = inject(BusinessStateService);
  private readonly toast = inject(ToastService);

  private copyResetTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly editDrawerOpen = signal<boolean>(false);
  protected readonly errors = signal<ProfileValidationErrors>({});
  protected readonly revealedKeys = signal<Readonly<Record<string, boolean>>>({});
  protected readonly copiedKey = signal<string | null>(null);

  protected readonly avatarInitials = computed(() =>
    resolveNavInitials(
      this.profileService.profile().displayName,
      this.accountSession.isIndividual() ? 'individual' : 'company',
    ),
  );

  protected readonly viewData = computed(() =>
    resolveProfileViewData({
      accountType: this.accountSession.isIndividual() ? 'individual' : 'company',
      profile: this.profileService.profile(),
      activeTin: this.accountSession.isIndividual()
        ? this.accountSession.activeIndividualTin()
        : this.accountSession.activeCompanyTin(),
      activeBusinessName: this.businesses.selectedBusiness()?.name ?? '',
      lang: this.i18n.lang(),
    }),
  );

  protected draftName = '';
  protected draftDesignation = '';
  protected draftEmail = '';
  protected draftMobile = '';
  protected draftEtin = '';
  protected draftCircle = '';
  protected draftZone = '';

  constructor() {
    effect(() => {
      this.profileService.profile();
      this.syncDraftFromStore();
    });
  }

  ngOnDestroy(): void {
    if (this.copyResetTimer) {
      clearTimeout(this.copyResetTimer);
      this.copyResetTimer = null;
    }
  }

  protected isRevealed(key: string): boolean {
    return !!this.revealedKeys()[key];
  }

  protected toggleReveal(key: string): void {
    this.revealedKeys.update((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  protected displayRowValue(row: ProfileDetailRow): string {
    if (!row.revealable || this.isRevealed(row.id)) {
      return row.value;
    }
    return row.maskedValue ?? row.value;
  }

  protected async copyValue(key: string, value: string, label: string): Promise<void> {
    if (!value) {
      return;
    }
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const helper = document.createElement('textarea');
        helper.value = value;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.focus();
        helper.select();
        copied = document.execCommand('copy');
        document.body.removeChild(helper);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      this.copiedKey.set(key);
      if (this.copyResetTimer) {
        clearTimeout(this.copyResetTimer);
      }
      this.copyResetTimer = setTimeout(() => {
        this.copiedKey.set(null);
      }, 1800);
      this.toast.show(
        this.viewData().copiedLabel,
        'info',
        this.i18n.isBangla() ? `${label} ক্লিপবোর্ডে কপি করা হয়েছে।` : `${label} copied to clipboard.`,
      );
    }
  }

  protected downloadProfile(): void {
    const data = this.viewData();
    const content = buildProfileDownloadContent(data);
    const suffix = data.tinRaw ? data.tinRaw.slice(-4) : 'summary';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `eReturn-taxpayer-profile-${suffix}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.toast.show(
      this.i18n.isBangla() ? 'প্রোফাইল ডাউনলোড হয়েছে' : 'Profile downloaded',
      'success',
      this.i18n.isBangla()
        ? 'সংবেদনশীল তথ্য মাস্ক রেখে প্রোফাইল সারসংক্ষেপ সংরক্ষিত হয়েছে।'
        : 'Saved taxpayer profile summary with sensitive details masked.',
    );
  }

  protected openEditDrawer(): void {
    this.syncDraftFromStore();
    this.editDrawerOpen.set(true);
  }

  protected closeEditDrawer(): void {
    this.editDrawerOpen.set(false);
    this.errors.set({});
  }

  private syncDraftFromStore(): void {
    const p = this.profileService.profile();
    this.draftName = p.displayName;
    this.draftDesignation = p.designation;
    this.draftEmail = p.email;
    this.draftMobile = p.mobile;
    this.draftEtin = p.eTin;
    this.draftCircle = p.circle;
    this.draftZone = p.zone;
    this.errors.set({});
  }

  protected saveProfile(): void {
    const result = this.profileService.saveProfile({
      displayName: this.draftName,
      designation: this.draftDesignation,
      email: this.draftEmail,
      mobile: this.draftMobile,
      eTin: this.draftEtin,
      circle: this.draftCircle,
      zone: this.draftZone,
    });

    if (!result.validation.isValid) {
      this.errors.set(result.validation.errors);
      return;
    }

    this.syncDraftFromStore();
    this.editDrawerOpen.set(false);
    const toastDetail = this.accountSession.isIndividual()
      ? this.i18n.isBangla()
        ? 'করদাতার প্রোফাইলের তথ্য হালনাগাদ হয়েছে।'
        : 'Taxpayer profile details updated.'
      : this.i18n.t('profile.toastSavedDetail');
    this.toast.show(this.i18n.t('profile.toastSaved'), 'success', toastDetail);
  }

  protected resetDraft(): void {
    this.syncDraftFromStore();
    this.toast.show(this.i18n.t('profile.toastReset'), 'info');
  }
}
