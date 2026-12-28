import { Injectable, computed, inject, signal } from '@angular/core';
import {
  AppLanguage,
  TranslationKey,
  isAppLanguage,
  resolveLanguageToggleLabel,
  resolveNextLanguage,
  translate,
  translateNavItem,
} from './language.rules';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly storage = inject(StorageService);
  private readonly storageKey = this.storage.makeKey('ui_lang');

  private readonly langSignal = signal<AppLanguage>('en');

  readonly lang = this.langSignal.asReadonly();
  readonly isBangla = computed(() => this.langSignal() === 'bn');
  readonly toggleChipLabel = computed(() => resolveLanguageToggleLabel(this.langSignal()));

  constructor() {
    this.hydrate();
  }

  private hydrate(): void {
    const saved = this.storage.read<{ readonly lang: AppLanguage }>(this.storageKey);
    if (saved && isAppLanguage(saved.lang)) {
      this.langSignal.set(saved.lang);
      this.applyDocumentLang(saved.lang);
    }
  }

  private applyDocumentLang(lang: AppLanguage): void {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = lang;
    }
  }

  setLanguage(lang: AppLanguage): void {
    if (this.langSignal() === lang) {
      return;
    }
    this.langSignal.set(lang);
    this.applyDocumentLang(lang);
    this.storage.write(this.storageKey, { lang });
  }

  toggle(): AppLanguage {
    const next = resolveNextLanguage(this.langSignal());
    this.setLanguage(next);
    return next;
  }

  t(key: TranslationKey): string {
    return translate(this.langSignal(), key);
  }

  navLabel(itemId: string, fallback: string): string {
    return translateNavItem(this.langSignal(), itemId, fallback);
  }
}
