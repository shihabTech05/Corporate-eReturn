import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getOrderedWorkspaceCloseActions,
  getWorkspaceCloseCopy,
} from './workspace-close-dialog.rules';

test('getWorkspaceCloseCopy returns polished English UI labels with optional workspace scope', () => {
  const copy = getWorkspaceCloseCopy('en', 'Audited Accounts');
  assert.equal(copy.eyebrow, 'Close Audited Accounts');
  assert.equal(copy.title, 'Leave this workspace?');
  assert.equal(copy.saveLabel, 'Save draft & exit');
  assert.equal(copy.discardLabel, 'Exit without saving');
  assert.equal(copy.restartLabel, 'Start over');
  assert.equal(copy.keepWorkingLabel, 'Keep working');
  assert.ok(copy.saveDescription.length > 20);
  assert.ok(copy.discardDescription.length > 20);
  assert.ok(copy.restartDescription.length > 20);
});

test('getWorkspaceCloseCopy returns Bangla copy when lang is bn', () => {
  const copy = getWorkspaceCloseCopy('bn', 'নিরীক্ষিত হিসাব');
  assert.match(copy.eyebrow, /নিরীক্ষিত হিসাব/);
  assert.ok(copy.title.length > 0);
  assert.ok(copy.saveLabel.length > 0);
  assert.ok(copy.discardLabel.length > 0);
  assert.ok(copy.restartLabel.length > 0);
});

test('getOrderedWorkspaceCloseActions orders Save, Exit without saving, and optional Start over', () => {
  assert.deepEqual(getOrderedWorkspaceCloseActions(true), [
    'save-and-exit',
    'exit-without-saving',
    'restart-work',
  ]);
  assert.deepEqual(getOrderedWorkspaceCloseActions(false), [
    'save-and-exit',
    'exit-without-saving',
  ]);
});
