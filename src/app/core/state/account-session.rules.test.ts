import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACCOUNT_SESSION_STORAGE_KEY,
  archiveAndResetCorruptAccountSession,
  canAccessIndividualRevisionForTin,
  clearAccountSession,
  readAccountSession,
  saveAccountSession,
} from './account-session.rules';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  failNextWrite = false;
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    if (this.failNextWrite) {
      this.failNextWrite = false;
      throw new Error('Write failure');
    }
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    if (this.failNextWrite) {
      this.failNextWrite = false;
      throw new Error('QuotaExceededError');
    }
    this.map.set(key, String(value));
  }
}

test('account-session: empty storage reads cleanly as null without error', () => {
  const storage = new MemoryStorage();
  const res = readAccountSession(storage);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.session, null);
  }
});

test('account-session: persists individual and company contexts distinctly', () => {
  const storage = new MemoryStorage();

  const indWrite = saveAccountSession(storage, {
    accountType: 'individual',
    taxpayerTin: '1234-5678-9012',
    taxpayerName: 'Ayesha Rahman',
  });
  assert.equal(indWrite.ok, true);
  if (indWrite.ok) {
    assert.equal(indWrite.session.accountType, 'individual');
    assert.equal(indWrite.session.taxpayerTin, '123456789012');
    assert.equal(indWrite.session.companyTin, undefined);
  }

  const compWrite = saveAccountSession(storage, {
    accountType: 'company',
    companyTin: '999988887777',
    directorTin: '111122223333',
    taxpayerName: 'Padma Textiles Ltd.',
    companyId: 'padma',
  });
  assert.equal(compWrite.ok, true);
  if (compWrite.ok) {
    assert.equal(compWrite.session.accountType, 'company');
    assert.equal(compWrite.session.taxpayerTin, '999988887777');
    assert.equal(compWrite.session.companyTin, '999988887777');
    assert.equal(compWrite.session.directorTin, '111122223333');
    assert.equal(compWrite.session.companyId, 'padma');
  }
});

test('account-session: corrupt bytes are preserved untouched on read, write, and clear until explicit recovery', () => {
  const storage = new MemoryStorage();
  const corruptRaw = '{"version":1,"accountType":BROKEN';
  storage.setItem(ACCOUNT_SESSION_STORAGE_KEY, corruptRaw);

  const read = readAccountSession(storage);
  assert.equal(read.ok, false);
  if (!read.ok) {
    assert.equal(read.corrupt, true);
    assert.equal(read.raw, corruptRaw);
  }

  const writeAttempt = saveAccountSession(storage, {
    accountType: 'individual',
    taxpayerTin: '123456789012',
  });
  assert.equal(writeAttempt.ok, false);
  assert.equal(storage.getItem(ACCOUNT_SESSION_STORAGE_KEY), corruptRaw);

  const clearAttempt = clearAccountSession(storage);
  assert.equal(clearAttempt.ok, false);
  assert.equal(storage.getItem(ACCOUNT_SESSION_STORAGE_KEY), corruptRaw);

  const recovery = archiveAndResetCorruptAccountSession(storage, new Date('2026-12-30T10:00:00Z'));
  assert.equal(recovery.ok, true);
  if (recovery.ok) {
    assert.ok(recovery.backupKey);
    assert.equal(storage.getItem(recovery.backupKey!), corruptRaw);
    assert.equal(storage.getItem(ACCOUNT_SESSION_STORAGE_KEY), null);
  }
});

test('account-session: canAccessIndividualRevisionForTin enforces strict individual TIN isolation', () => {
  const storage = new MemoryStorage();
  const indA = saveAccountSession(storage, {
    accountType: 'individual',
    taxpayerTin: '111122223333',
  });
  assert.equal(indA.ok, true);
  if (indA.ok) {
    assert.equal(canAccessIndividualRevisionForTin(indA.session, '111122223333'), true);
    assert.equal(canAccessIndividualRevisionForTin(indA.session, '444455556666'), false);
    assert.equal(canAccessIndividualRevisionForTin(indA.session, ''), false);
  }

  const indNoTin = saveAccountSession(storage, {
    accountType: 'individual',
    taxpayerTin: '',
  });
  assert.equal(indNoTin.ok, true);
  if (indNoTin.ok) {
    assert.equal(canAccessIndividualRevisionForTin(indNoTin.session, '111122223333'), false);
  }

  const comp = saveAccountSession(storage, {
    accountType: 'company',
    companyTin: '111122223333',
  });
  assert.equal(comp.ok, true);
  if (comp.ok) {
    assert.equal(canAccessIndividualRevisionForTin(comp.session, '111122223333'), false);
  }

  assert.equal(canAccessIndividualRevisionForTin(null, '111122223333'), false);
});
