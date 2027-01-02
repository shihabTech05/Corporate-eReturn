import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AccountSessionService } from '../../core/state/account-session.service';
import { AppLanguage } from '../../core/state/language.rules';
import { LanguageService } from '../../core/state/language.service';
import { ProfileValidationErrors } from '../../core/state/profile.rules';
import { ProfileService } from '../../core/state/profile.service';
import { ShellStateService } from '../../core/state/shell-state.service';
import { ToastService } from '../../core/state/toast.service';
import { BusinessStateService } from '../business/business-state.service';
import { AppButtonComponent } from '../../shared/components/app-button/app-button.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';

@Component({
  selector: 'er-profile-view',
  standalone: true,
  imports: [CommonModule, FormsModule, AppButtonComponent, FormFieldComponent, ConfirmDialogComponent],
  template: `
    <section class="er-page-shell" aria-labelledby="er-profile-heading">
      <header class="er-profile-hero">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <div class="er-profile-avatar" aria-hidden="true">{{ profileService.initials() }}</div>
            <div class="min-w-0">
              <h1 id="er-profile-heading" class="er-page-title mb-0">
                {{ profileService.profile().displayName }}
              </h1>
              <p class="er-profile-meta mb-0">
                @if (accountSession.isIndividual()) {
                  eTIN <span class="er-tabular" data-er-profile-individual-tin>{{ accountSession.activeIndividualTin() || profileService.profile().eTin || '—' }}</span>
                } @else {
                  {{ profileService.profile().designation }} · eTIN {{ profileService.profile().eTin }}
                }
              </p>
              <p class="er-profile-company mb-0">
                @if (accountSession.isIndividual()) {
                  <span>{{ i18n.isBangla() ? 'ব্যক্তিগত অ্যাকাউন্ট' : 'Individual Account' }}</span>
                } @else {
                  {{ i18n.t('profile.activeCompany') }}:
                  <strong>{{ activeBusinessName() }}</strong>
                  @if (accountSession.activeCompanyTin(); as cTin) {
                    · <span class="er-tabular" data-er-profile-company-tin>Company TIN {{ cTin }}</span>
                  }
                  @if (accountSession.activeDirectorTin(); as dTin) {
                    · <span class="er-tabular" data-er-profile-director-tin>Director TIN {{ dTin }}</span>
                  }
                }
                · AY {{ shell.selectedAssessmentYear() }}
              </p>
            </div>
          </div>

          @if (accountSession.isIndividual()) {
            <er-button
              [label]="i18n.isBangla() ? 'ড্যাশবোর্ডে ফিরুন' : 'Return to Dashboard'"
              variant="secondary"
              size="md"
              icon="bi-arrow-left"
              (clicked)="goHome()"
            />
          } @else {
            <er-button
              [label]="i18n.t('profile.manageBusiness')"
              variant="secondary"
              size="md"
              icon="bi-building"
              (clicked)="openManageBusiness()"
            />
          }
        </div>
      </header>

      <div class="er-profile-grid">
        <form class="er-profile-card" (ngSubmit)="saveProfile()" novalidate>
          <div class="er-card-header">
            <h2 class="er-card-title mb-1">
              {{ accountSession.isIndividual() ? (i18n.isBangla() ? 'করদাতার তথ্য' : 'Taxpayer details') : i18n.t('profile.sectionRep') }}
            </h2>
            <p class="er-card-subtitle mb-0">
              {{
                accountSession.isIndividual()
                  ? (i18n.isBangla() ? 'আপনার ব্যক্তিগত ই-রিটার্ন পরিচয় ও যোগাযোগের তথ্য হালনাগাদ রাখুন।' : 'Manage your individual eReturn identity and contact details.')
                  : i18n.t('profile.sectionRepDesc')
              }}
            </p>
          </div>

          <div class="er-form-grid">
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
                class="form-control"
                [(ngModel)]="draftEtin"
                [readonly]="accountSession.isIndividual() && !!accountSession.activeIndividualTin()"
                [class.is-invalid]="!!errors().eTin"
                [attr.aria-invalid]="!!errors().eTin"
                [attr.aria-readonly]="accountSession.isIndividual() && !!accountSession.activeIndividualTin() ? 'true' : null"
                [attr.aria-describedby]="errors().eTin ? 'profile-etin-error' : 'profile-etin-hint'"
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

            <er-form-field
              class="er-form-field--full"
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
          </div>

          <div class="er-card-footer d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span class="er-saved-meta">
              {{ i18n.t('profile.savedAt') }}: {{ profileService.profile().updatedAtLabel }}
            </span>
            <div class="d-flex flex-wrap align-items-center gap-2">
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
                size="xl"
                icon="bi-check2"
              />
            </div>
          </div>
        </form>

        <div class="d-flex flex-column gap-3">
          <section class="er-profile-card">
            <div class="er-card-header">
              <h2 class="er-card-title mb-1">{{ i18n.t('profile.sectionPrefs') }}</h2>
              <p class="er-card-subtitle mb-0">{{ i18n.t('profile.sectionPrefsDesc') }}</p>
            </div>

            <div class="er-pref-row">
              <span class="er-pref-label">{{ i18n.t('profile.langLabel') }}</span>
              <div class="er-lang-segmented" role="group" [attr.aria-label]="i18n.t('profile.langLabel')">
                <button
                  type="button"
                  class="er-lang-option"
                  [class.is-active]="!i18n.isBangla()"
                  [attr.aria-pressed]="!i18n.isBangla()"
                  (click)="switchLanguage('en')"
                >
                  {{ i18n.t('profile.langEn') }}
                </button>
                <button
                  type="button"
                  class="er-lang-option"
                  [class.is-active]="i18n.isBangla()"
                  [attr.aria-pressed]="i18n.isBangla()"
                  (click)="switchLanguage('bn')"
                >
                  {{ i18n.t('profile.langBn') }}
                </button>
              </div>
            </div>

            <div class="er-pref-row">
              <span class="er-pref-label">{{ i18n.t('profile.ayLabel') }}</span>
              <span class="er-pref-value">AY {{ shell.selectedAssessmentYear() }}</span>
            </div>
          </section>

          <section class="er-profile-card">
            <div class="er-card-header">
              <h2 class="er-card-title mb-1">{{ i18n.t('profile.sectionAccount') }}</h2>
              <p class="er-card-subtitle mb-0">{{ i18n.t('profile.sectionAccountDesc') }}</p>
            </div>

            <div class="d-flex justify-content-start">
              <er-button
                [label]="i18n.t('profile.logoutBtn')"
                variant="destructive-outline"
                size="md"
                icon="bi-box-arrow-right"
                (clicked)="logoutDialogOpen.set(true)"
              />
            </div>
          </section>
        </div>
      </div>
    </section>

    <er-confirm-dialog
      [open]="logoutDialogOpen()"
      [centered]="true"
      [title]="i18n.t('logout.title')"
      [message]="i18n.t('logout.message')"
      [confirmLabel]="i18n.t('logout.confirm')"
      [cancelLabel]="i18n.t('logout.cancel')"
      variant="destructive"
      (confirmed)="confirmLogout()"
      (cancelled)="logoutDialogOpen.set(false)"
    />
  `,
  styles: [
    `
      .er-page-shell {
        display: flex;
        flex-direction: column;
        gap: 14px;
        width: 100%;
      }

      .er-profile-hero,
      .er-profile-card {
        background: var(--er-bg-surface);
        border: 1px solid var(--er-border);
        border-radius: 16px;
        padding: 18px 20px;
        box-shadow: var(--er-shadow-xs);
      }

      .er-profile-avatar {
        width: 52px;
        height: 52px;
        border-radius: 14px;
        background: var(--er-primary-soft);
        border: 1px solid var(--er-info-border);
        color: var(--er-primary);
        font-size: 1.15rem;
        font-weight: var(--er-fw-semibold);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .er-page-title {
        font-size: var(--er-fs-xl);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
        letter-spacing: -0.02em;
      }

      .er-profile-meta {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
        font-variant-numeric: tabular-nums;
      }

      .er-profile-company {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
      }

      .er-profile-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
        gap: 20px;
        align-items: start;
      }

      .er-card-header {
        margin-bottom: 18px;
      }

      .er-card-title {
        font-size: var(--er-fs-lg);
        font-weight: var(--er-fw-semibold);
        color: var(--er-ink);
      }

      .er-card-subtitle {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
      }

      .er-form-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px 16px;
      }

      .er-form-field--full {
        grid-column: 1 / -1;
      }

      .er-card-footer {
        margin-top: 8px;
        padding-top: 16px;
        border-top: 1px solid var(--er-border);
      }

      .er-saved-meta {
        font-size: var(--er-fs-sm);
        color: var(--er-ink-muted);
      }

      .er-pref-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 0;
        border-top: 1px solid var(--er-border);
      }

      .er-pref-label {
        font-size: var(--er-fs-base);
        font-weight: var(--er-fw-medium);
        color: var(--er-ink);
      }

      .er-pref-value {
        font-size: var(--er-fs-base);
        color: var(--er-ink-secondary);
        font-variant-numeric: tabular-nums;
      }

      .er-lang-segmented {
        display: inline-flex;
        padding: 3px;
        border-radius: 10px;
        background: var(--er-bg-subtle);
        border: 1px solid var(--er-border);
        gap: 2px;
      }

      .er-lang-option {
        appearance: none;
        border: 0;
        background: transparent;
        color: var(--er-ink-secondary);
        min-height: 32px;
        padding: 0 12px;
        border-radius: 8px;
        font-size: var(--er-fs-sm);
        font-weight: var(--er-fw-medium);
        cursor: pointer;
        transition: background-color 0.14s ease, color 0.14s ease;

        &.is-active {
          background: var(--er-bg-surface);
          color: var(--er-primary);
          font-weight: var(--er-fw-semibold);
          box-shadow: var(--er-shadow-xs);
        }
      }

      .er-local-note {
        margin-top: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--er-bg-subtle);
        border: 1px solid var(--er-border);
        color: var(--er-ink-muted);
        font-size: var(--er-fs-sm);
        display: flex;
        align-items: flex-start;
        gap: 8px;

        .bi {
          color: var(--er-primary);
          margin-top: 2px;
          flex-shrink: 0;
        }
      }

      @media (max-width: 1080px) {
        .er-profile-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 760px) {
        .er-page-shell {
          gap: 14px;
        }

        .er-profile-hero,
        .er-profile-card {
          padding: 15px 14px;
          border-radius: 16px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
        }

        .er-profile-hero .d-flex.flex-wrap {
          flex-direction: column;
          align-items: stretch !important;
          gap: 12px !important;
        }

        .er-profile-avatar {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          font-size: 1rem;
        }

        .er-page-title {
          font-size: 1.15rem;
          line-height: 1.25;
        }

        .er-profile-meta,
        .er-profile-company {
          font-size: 0.78rem;
          line-height: 1.35;
        }

        .er-profile-hero ::ng-deep er-button button {
          width: 100%;
          border-radius: 12px;
          min-height: 44px;
          font-size: 0.875rem;
        }

        .er-card-header {
          margin-bottom: 12px;
        }

        .er-card-title {
          font-size: 1.05rem;
        }

        .er-card-subtitle {
          font-size: 0.8125rem;
        }

        .er-form-grid {
          grid-template-columns: 1fr;
          gap: 2px;
        }

        .er-card-footer {
          flex-direction: column;
          align-items: stretch !important;
          gap: 10px !important;

          > .d-flex {
            width: 100%;
            display: grid !important;
            grid-template-columns: 0.85fr 1.15fr;
            gap: 8px;

            ::ng-deep er-button {
              width: 100%;
            }

            ::ng-deep er-button button {
              width: 100%;
              border-radius: 12px;
              min-height: 46px;
              font-size: 0.875rem;
              padding: 0 12px;
            }
          }
        }

        .er-lang-option {
          min-height: 40px;
          padding: 0 14px;
        }

        .er-profile-card ::ng-deep .btn-er-destructive-outline {
          width: 100%;
          border-radius: 12px;
          min-height: 46px;
        }
      }
    `,
  ],
})
export class ProfileViewComponent {
  protected readonly accountSession = inject(AccountSessionService);
  protected readonly profileService = inject(ProfileService);
  protected readonly i18n = inject(LanguageService);
  protected readonly shell = inject(ShellStateService);
  private readonly businesses = inject(BusinessStateService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly activeBusinessName = computed(
    () => this.businesses.selectedBusiness()?.name ?? this.shell.activeBusinessName(),
  );
  protected readonly errors = signal<ProfileValidationErrors>({});
  protected readonly logoutDialogOpen = signal<boolean>(false);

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

  saveProfile(): void {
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
    this.toast.show(
      this.i18n.t('profile.toastSaved'),
      'success',
      this.i18n.t('profile.toastSavedDetail'),
    );
  }

  resetDraft(): void {
    this.syncDraftFromStore();
    this.toast.show(this.i18n.t('profile.toastReset'), 'info');
  }

  switchLanguage(lang: AppLanguage): void {
    if (this.i18n.lang() === lang) {
      return;
    }
    this.i18n.setLanguage(lang);
    this.toast.show(
      this.i18n.t('lang.switchedTitle'),
      'info',
      this.i18n.t('lang.switchedDetail'),
    );
  }

  openManageBusiness(): void {
    void this.router.navigate(['/businesses']);
  }

  goHome(): void {
    this.shell.setActiveSidebar('home');
    void this.router.navigate(['/home']);
  }

  confirmLogout(): void {
    this.logoutDialogOpen.set(false);
    this.shell.closeMobileSidebar();
    this.accountSession.clear();
    this.toast.show(
      this.i18n.t('logout.toastTitle'),
      'info',
      this.i18n.t('logout.toastDetail'),
    );
    void this.router.navigate(['/']);
  }
}
