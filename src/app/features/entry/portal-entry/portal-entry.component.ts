import { ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AccountSessionService } from '../../../core/state/account-session.service';
import { LanguageService } from '../../../core/state/language.service';
import { ToastService } from '../../../core/state/toast.service';
import { seedIndividualHistoricalFixtureForDemo } from '../../individual-return/individual-historical-fixture.rules';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { LanguageToggleComponent } from '../../../shared/components/language-toggle/language-toggle.component';
import { handleFocusTrapKeydown } from '../../../shared/utils/focus-trap';
import type { AuthView } from './portal-auth.validation';
import { HERO_SLIDES, HERO_SLIDE_INTERVAL_MS, nextHeroSlideIndex, type HeroSlide } from './hero-slider';
import {
  isBottomRowService,
  orderServicesForLayout,
  type GridLayout,
  type PortalServiceId,
} from './portal-layout';
import { AuthContinuePayload, PortalAuthViewComponent } from './portal-auth-view.component';
import { PortalHelpDrawerComponent } from './portal-help-drawer.component';
import { ServiceLineArtComponent } from './service-line-art.component';

type PortalLanguage = 'en' | 'bn';
type EntryPage = 'landing' | 'auth';
type ServiceId = PortalServiceId;

interface PortalService {
  id: ServiceId;
  title: string;
  bnTitle: string;
  subtitle: string;
  bnSubtitle: string;
  href: string;
  tone: string;
  art: string;
}

@Component({
  selector: 'er-portal-entry',
  standalone: true,
  imports: [AppButtonComponent, LanguageToggleComponent, ServiceLineArtComponent, PortalAuthViewComponent, PortalHelpDrawerComponent],
  templateUrl: './portal-entry.component.html',
  styleUrl: './portal-entry.component.scss',
})
export class PortalEntryComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly languageService = inject(LanguageService);
  private readonly accountSession = inject(AccountSessionService);
  private readonly toast = inject(ToastService);

  @ViewChild('authChoiceDialog') private authChoiceDialog?: ElementRef<HTMLElement>;
  @ViewChild('biometricNoticeDialog') private biometricNoticeDialog?: ElementRef<HTMLElement>;
  @ViewChild(PortalHelpDrawerComponent) private helpDrawerComponent?: PortalHelpDrawerComponent;
  @ViewChild(PortalAuthViewComponent) private authViewComponent?: PortalAuthViewComponent;
  private lastDialogTrigger: HTMLElement | null = null;

  readonly services: PortalService[] = [
    {
      id: 'ereturn', title: 'eReturn', bnTitle: 'ই-রিটার্ন',
      subtitle: 'File your tax return', bnSubtitle: 'আয়কর রিটার্ন দাখিল করুন',
      href: '#', tone: 'blue', art: 'service-ereturn.svg',
    },
    {
      id: 'etin', title: 'eTIN', bnTitle: 'ই-টিআইএন',
      subtitle: 'Register as a taxpayer', bnSubtitle: 'করদাতা নিবন্ধন করুন',
      href: 'https://incometax.gov.bd/', tone: 'slate', art: 'service-etin.svg',
    },
    {
      id: 'psr', title: 'ReturnVerify / PSR', bnTitle: 'রিটার্ন যাচাই / পিএসআর',
      subtitle: 'Verify your return', bnSubtitle: 'রিটার্ন যাচাই করুন',
      href: 'https://etaxnbr.gov.bd/#/submission-verification',
      tone: 'violet', art: 'service-psr.svg',
    },
    {
      id: 'trms', title: 'TRMS', bnTitle: 'টিআরএমএস',
      subtitle: 'Tax representatives', bnSubtitle: 'কর প্রতিনিধি ব্যবস্থাপনা',
      href: 'https://trms.nbr.gov.bd/', tone: 'gold', art: 'service-trms.svg',
    },
    {
      id: 'etds', title: 'eTaxPayment (eTDS)', bnTitle: 'ই-ট্যাক্স পেমেন্ট (ই-টিডিএস)',
      subtitle: 'Manage source tax', bnSubtitle: 'উৎস কর পরিচালনা করুন',
      href: 'https://etds.gov.bd/login', tone: 'teal', art: 'service-etds.svg',
    },
    {
      id: 'etaxservice', title: 'eTaxService', bnTitle: 'ই-ট্যাক্স সার্ভিস',
      subtitle: 'Tax support team', bnSubtitle: 'কর সহায়তা দল',
      href: 'https://ticket.etaxnbr.gov.bd/', tone: 'taupe', art: 'service-support.svg',
    },
  ];

  readonly heroSlides: readonly HeroSlide[] = HERO_SLIDES;

  private readonly translations: Record<string, { en: string; bn: string }> = {
    serviceCards: { en: 'NBR Taxpayer Service Portals', bn: 'এনবিআর অনলাইন কর সেবা পোর্টাল' },
    registeredPrompt: { en: 'Are you registered in eReturn System?', bn: 'আপনি কি ই-রিটার্ন সিস্টেমে নিবন্ধিত?' },
    alreadyRegistered: { en: 'I am already registered', bn: 'আমি ইতিমধ্যে নিবন্ধিত' },
    notRegistered: { en: 'I am not yet registered', bn: 'আমি এখনো নিবন্ধিত নই' },
    close: { en: 'Close dialog', bn: 'ডায়ালগ বন্ধ করুন' },
    noticeTitle: { en: 'Biometric SIM Verification Required', bn: 'বায়োমেট্রিক সিম যাচাই প্রয়োজন' },
    noticeIntro: { en: 'Before registration, check that your mobile number is biometrically verified.', bn: 'নিবন্ধনের আগে মোবাইল নম্বরটি বায়োমেট্রিকভাবে যাচাইকৃত কিনা পরীক্ষা করুন।' },
    noticeDial: { en: 'Dial *16001# from your phone to check the biometric registration status.', bn: 'বায়োমেট্রিক নিবন্ধনের অবস্থা জানতে ফোন থেকে *১৬০০১# ডায়াল করুন।' },
    faq: { en: 'FAQ & Support', bn: 'প্রশ্নোত্তর ও সহায়তা' },
    ok: { en: 'OK', bn: 'ঠিক আছে' },
  };

  page: EntryPage = 'landing';
  language: PortalLanguage = this.languageService.lang();
  gridLayout: GridLayout = this.language === 'bn' ? 'equal' : 'bento';
  authView: AuthView = 'signin';
  authChoiceOpen = false;
  biometricNoticeOpen = false;
  helpOpen = false;
  readonly heroSlideIndex = signal(0);

  private heroSliderTimer?: number;
  private readonly onHashChange = (): void => {
    this.ngZone.run(() => {
      this.syncFromHash();
      this.cdr.detectChanges();
    });
  };

  ngOnInit(): void {
    this.language = this.languageService.lang();
    this.gridLayout = this.language === 'bn' ? 'equal' : 'bento';
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = this.language;
    }
    this.syncFromHash();
    this.startHeroSlider();
    window.addEventListener('hashchange', this.onHashChange);
  }

  ngOnDestroy(): void {
    window.removeEventListener('hashchange', this.onHashChange);
    if (this.heroSliderTimer !== undefined) window.clearInterval(this.heroSliderTimer);
  }

  t(key: string): string {
    const item = this.translations[key];
    return item?.[this.language] ?? key;
  }

  visibleServices(): PortalService[] {
    return orderServicesForLayout(this.services, this.gridLayout);
  }

  serviceCardClass(service: PortalService): string {
    const base = `tp-service tp-service--${service.tone} tp-service--${service.id}`;
    if (this.gridLayout === 'equal') return `${base} tp-service--equal`;
    if (service.id === 'ereturn') return `${base} tp-service--lead`;
    if (
      this.gridLayout === 'stacked'
      || service.id === 'etin'
      || service.id === 'etds'
      || service.id === 'etaxservice'
    ) {
      const bottom = isBottomRowService(service.id, this.gridLayout) ? ' tp-service--bottom' : '';
      return `${base} tp-service--wide${bottom}`;
    }
    return `${base} tp-service--square`;
  }

  serviceArtClass(service: PortalService): string {
    if (this.gridLayout === 'equal') {
      const ereturnEqual = service.id === 'ereturn' ? ' tp-service-art--ereturn-equal' : '';
      return `tp-service-art tp-service-art--equal${ereturnEqual}`;
    }
    if (service.id === 'ereturn') return 'tp-service-art tp-service-art--lead';
    return `tp-service-art tp-service-art--${service.id}`;
  }

  serviceTitle(service: PortalService): string {
    return this.language === 'bn' ? service.bnTitle : service.title;
  }

  serviceSubtitle(service: PortalService): string {
    return this.language === 'bn' ? service.bnSubtitle : service.subtitle;
  }

  toggleLanguage(): void {
    this.language = this.language === 'en' ? 'bn' : 'en';
    this.gridLayout = this.language === 'bn' ? 'equal' : 'bento';
    this.languageService.setLanguage(this.language);
    this.cdr.detectChanges();
  }

  activateStackedLayout(): void {
    this.gridLayout = 'stacked';
  }

  resetToDefaultLayout(event?: Event): void {
    event?.preventDefault();
    this.language = 'en';
    this.gridLayout = 'bento';
    this.languageService.setLanguage('en');
    this.cdr.detectChanges();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  activateService(event: MouseEvent, service: PortalService): void {
    if (service.id === 'ereturn') {
      event.preventDefault();
      this.rememberTrigger();
      this.authChoiceOpen = true;
      this.focusOverlay(() => this.authChoiceDialog?.nativeElement);
    }
  }

  chooseAuth(view: AuthView): void {
    this.authChoiceOpen = false;
    this.lastDialogTrigger = null;
    this.openAuth(view, false);
  }

  openAuth(view: AuthView, captureTrigger = true): void {
    this.authView = view;
    this.page = 'auth';
    this.authViewComponent?.resetViewState();
    if (view === 'signup') {
      if (captureTrigger) {
        this.rememberTrigger();
      } else {
        this.lastDialogTrigger = null;
      }
      this.biometricNoticeOpen = true;
      this.focusOverlay(() => this.biometricNoticeDialog?.nativeElement);
    }
    this.writeHash(view);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  backToPortal(): void {
    this.page = 'landing';
    this.authChoiceOpen = false;
    this.biometricNoticeOpen = false;
    this.helpOpen = false;
    this.lastDialogTrigger = null;
    if (window.location.hash) window.location.hash = '#/';
  }

  openBiometricNotice(): void {
    this.rememberTrigger();
    this.biometricNoticeOpen = true;
    this.focusOverlay(() => this.biometricNoticeDialog?.nativeElement);
  }

  openBiometricFromHelp(): void {
    this.helpOpen = false;
    this.openBiometricNotice();
  }

  closeNotice(): void {
    this.biometricNoticeOpen = false;
    this.restoreTriggerFocus();
  }

  closeHelp(): void {
    this.helpOpen = false;
    this.restoreTriggerFocus();
  }

  openHelp(): void {
    this.rememberTrigger();
    this.helpOpen = true;
    this.focusOverlay(() => this.helpDrawerComponent?.getDrawerElement() ?? undefined);
  }

  closeAuthChoice(): void {
    this.authChoiceOpen = false;
    this.restoreTriggerFocus();
  }

  continueToDashboard(payload: AuthContinuePayload): void {
    const res = this.accountSession.setSession({
      accountType: payload.accountType,
      taxpayerTin: payload.taxpayerTin,
      taxpayerName: payload.taxpayerName,
      companyTin: payload.companyTin,
      directorTin: payload.directorTin,
      companyId: payload.companyId,
    });
    if (!res.ok) {
      this.toast.show(
        'Account session storage warning',
        'warning',
        res.error,
      );
    } else {
      try {
        seedIndividualHistoricalFixtureForDemo(window.localStorage, res.session);
      } catch {
        // Ignore restricted storage; demo history screen surfaces storage warnings directly.
      }
    }
    void this.router.navigateByUrl('/home');
  }

  closeOnEscape(event: KeyboardEvent): void {
    const activeDialog = this.getActiveOverlayElement();
    if (!activeDialog) return;

    if (event.key === 'Tab') {
      handleFocusTrapKeydown(event, activeDialog);
      return;
    }

    if (event.key !== 'Escape') return;
    event.stopPropagation();
    if (this.helpOpen) this.closeHelp();
    else if (this.biometricNoticeOpen) this.closeNotice();
    else if (this.authChoiceOpen) this.closeAuthChoice();
  }

  private getActiveOverlayElement(): HTMLElement | null {
    if (this.helpOpen) return this.helpDrawerComponent?.getDrawerElement() ?? null;
    if (this.biometricNoticeOpen) return this.biometricNoticeDialog?.nativeElement ?? null;
    if (this.authChoiceOpen) return this.authChoiceDialog?.nativeElement ?? null;
    return null;
  }

  private rememberTrigger(): void {
    this.lastDialogTrigger =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }

  private focusOverlay(getEl: () => HTMLElement | undefined): void {
    window.setTimeout(() => {
      this.cdr.detectChanges();
      getEl()?.focus();
    }, 0);
  }

  private restoreTriggerFocus(): void {
    const target = this.lastDialogTrigger;
    this.lastDialogTrigger = null;
    window.setTimeout(() => {
      if (target?.isConnected && !this.getActiveOverlayElement()) {
        target.focus();
        return;
      }
      this.focusAuthFallback();
    }, 0);
  }

  private focusAuthFallback(): void {
    if (this.page !== 'auth') {
      const lead = document.querySelector<HTMLElement>('button.tp-service--lead, a.tp-service--lead');
      lead?.focus();
      return;
    }
    const preferredIds = this.authViewComponent?.preferredFocusIds() ?? ['signin-tin', 'signin-password'];
    for (const id of preferredIds) {
      const el = document.getElementById(id);
      if (el instanceof HTMLElement && el.offsetParent !== null) {
        el.focus();
        return;
      }
    }
    const firstControl = document.querySelector<HTMLElement>(
      '.tp-auth-card input:not([disabled]), .tp-auth-card button:not([disabled]), .tp-auth-card a[href]',
    );
    firstControl?.focus();
  }

  private startHeroSlider(): void {
    if (this.heroSliderTimer !== undefined) window.clearInterval(this.heroSliderTimer);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    this.heroSliderTimer = window.setInterval(() => {
      if (this.page === 'landing') {
        this.ngZone.run(() => {
          this.heroSlideIndex.update((index) => nextHeroSlideIndex(index, this.heroSlides.length));
          this.cdr.detectChanges();
        });
      }
    }, HERO_SLIDE_INTERVAL_MS);
  }

  private writeHash(view: AuthView): void {
    const route: Record<AuthView, string> = {
      signin: 'sign-in', signup: 'sign-up', 'forgot-password': 'forgot-password',
      'change-mobile': 'change-mobile', nrb: 'nrb',
    };
    if (window.location.hash !== '#/' + route[view]) window.location.hash = '#/' + route[view];
  }

  private syncFromHash(): void {
    const route: Record<string, AuthView> = {
      '#/sign-in': 'signin', '#/sign-up': 'signup', '#/forgot-password': 'forgot-password',
      '#/change-mobile': 'change-mobile', '#/nrb': 'nrb',
    };
    const view = route[window.location.hash];
    if (view) {
      this.page = 'auth';
      this.authView = view;
      this.authChoiceOpen = false;
      if (view === 'signup') {
        this.lastDialogTrigger = null;
        this.biometricNoticeOpen = true;
        this.focusOverlay(() => this.biometricNoticeDialog?.nativeElement);
      }
    } else {
      this.page = 'landing';
    }
  }
}
