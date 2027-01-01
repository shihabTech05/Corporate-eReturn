import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  UI_TRANSLATIONS,
  isAppLanguage,
  resolveLanguageToggleLabel,
  resolveNextLanguage,
  translate,
  translateNavItem,
} from './language.rules';

describe('language.rules', () => {
  it('validates supported language codes', () => {
    assert.equal(isAppLanguage('en'), true);
    assert.equal(isAppLanguage('bn'), true);
    assert.equal(isAppLanguage('fr'), false);
    assert.equal(isAppLanguage(null), false);
  });

  it('toggles between English and Bangla and displays target chip label', () => {
    assert.equal(resolveNextLanguage('en'), 'bn');
    assert.equal(resolveNextLanguage('bn'), 'en');
    assert.equal(resolveLanguageToggleLabel('en'), 'বাংলা');
    assert.equal(resolveLanguageToggleLabel('bn'), 'EN');
  });

  it('keeps EN and BN translation key sets in complete parity', () => {
    const enKeys = Object.keys(UI_TRANSLATIONS.en).sort();
    const bnKeys = Object.keys(UI_TRANSLATIONS.bn).sort();
    assert.deepEqual(bnKeys, enKeys);
  });

  it('translates nav items and falls back cleanly for unknown ids', () => {
    assert.equal(translate('en', 'utility.logout'), 'Logout');
    assert.equal(translate('bn', 'utility.logout'), 'লগআউট');
    assert.equal(translate('en', 'shell.submission'), 'Submission');
    assert.equal(translate('bn', 'shell.submission'), 'দাখিল');
    assert.equal(translate('en', 'shell.transactionsShort'), 'Transactions');
    assert.equal(translate('bn', 'shell.transactionsShort'), 'লেনদেন');
    assert.equal(translateNavItem('en', 'tax-record-return', 'Return'), 'Return');
    assert.equal(translateNavItem('bn', 'tax-record-return', 'Return'), 'রিটার্ন');
    assert.equal(
      translateNavItem('en', 'payment-transaction-history', 'Fallback'),
      'Payment & Transaction History',
    );
    assert.equal(
      translateNavItem('bn', 'payment-transaction-history', 'Fallback'),
      'পেমেন্ট ও লেনদেন ইতিহাস',
    );
    assert.equal(translateNavItem('bn', 'notifications', 'Notifications'), 'নোটিফিকেশন');
    assert.equal(translateNavItem('bn', 'unknown-item', 'Fallback'), 'Fallback');
  });
});
