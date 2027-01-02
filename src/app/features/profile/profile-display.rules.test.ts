import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { defaultProfileForAccount, defaultTaxpayerProfile } from '../../core/state/profile.rules';
import {
  buildProfileDownloadContent,
  formatFullMobile,
  formatGroupedProfileTin,
  maskEmailAddress,
  maskLandlinePhone,
  maskMobileNumber,
  maskProfileTin,
  resolveProfileViewData,
} from './profile-display.rules';

describe('profile-display.rules', () => {
  it('masks TIN, mobile, email, and landline phone matching the reference style', () => {
    assert.equal(formatGroupedProfileTin('482910374652'), '4829 1037 4652');
    assert.equal(maskProfileTin('577123456789'), '577*********');
    assert.equal(maskProfileTin('482910374652'), '482*********');
    assert.equal(maskProfileTin(''), '');

    assert.equal(formatFullMobile('01711223344'), '+880 1711-223344');
    assert.equal(maskMobileNumber('01711223344'), '+880**********');
    assert.equal(maskMobileNumber('+8801711223344'), '+880**********');
    assert.equal(maskMobileNumber(''), '');

    assert.equal(maskEmailAddress('email@example.com'), 'em***@******.***');
    assert.equal(maskEmailAddress('nasim@padmatextiles.com.bd'), 'na***@******.**');
    assert.equal(maskEmailAddress(''), '');

    assert.equal(maskLandlinePhone('02-9345678'), '02-9******');
    assert.equal(maskLandlinePhone(''), '');
  });

  it('builds isolated Individual profile data with zero corporate leakage', () => {
    const indProfile = defaultProfileForAccount('individual', {
      taxpayerName: 'Tahmina Akter',
      taxpayerTin: '482910374652',
    });
    const view = resolveProfileViewData({
      accountType: 'individual',
      profile: indProfile,
      activeTin: '482910374652',
      activeBusinessName: 'Padma Textiles Ltd.',
      lang: 'en',
    });

    assert.equal(view.pageTitle, 'Taxpayer profile');
    assert.equal(view.displayName, 'Tahmina Akter');
    assert.equal(view.tinMasked, '482*********');
    assert.equal(view.tinFullFormatted, '4829 1037 4652');
    assert.equal(view.summaryCells.length, 6);
    assert.equal(view.personalHeading, 'Personal information');
    assert.equal(view.contactHeading, 'Contact and addresses');
    assert.equal(view.certificateHeading, 'Certificate details');

    const mobileRow = view.contactRows.find((r) => r.id === 'mobile');
    assert.equal(mobileRow?.revealable, false);
    assert.equal(mobileRow?.value, 'Not provided');

    const serialized = JSON.stringify(view);
    assert.doesNotMatch(serialized, /Nasim Rahman|Chief Financial Officer|padmatextiles|Padma Textiles/i);
  });

  it('builds Company profile data and Bangla localization cleanly', () => {
    const compProfile = defaultTaxpayerProfile();
    const view = resolveProfileViewData({
      accountType: 'company',
      profile: compProfile,
      activeTin: compProfile.eTin,
      activeBusinessName: 'Padma Textiles Ltd.',
      lang: 'bn',
    });

    assert.equal(view.pageTitle, 'করদাতার প্রোফাইল');
    assert.equal(view.personalHeading, 'প্রতিনিধি ও প্রতিষ্ঠানের তথ্য');
    assert.equal(view.contactHeading, 'যোগাযোগ ও ঠিকানা');
    assert.equal(view.certificateHeading, 'সার্টিফিকেটের বিবরণ');

    const mobileRow = view.contactRows.find((r) => r.id === 'mobile');
    assert.equal(mobileRow?.revealable, true);
    assert.equal(mobileRow?.maskedValue, '+880**********');

    const download = buildProfileDownloadContent(view);
    assert.ok(download.includes('করদাতার প্রোফাইল'));
    assert.ok(download.includes('482*********'));
    assert.ok(!download.includes('482910374652'), 'Download summary keeps sensitive TIN masked');
  });
});
