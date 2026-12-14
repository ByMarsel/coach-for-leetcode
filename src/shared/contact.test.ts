import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTACT_EMAIL, contactMailto } from './contact.ts';

test('the contact address is the Patterns Hero privacy mailbox', () => {
  assert.equal(CONTACT_EMAIL, 'privacy@patternshero.com');
});

test('mailto link with and without a subject', () => {
  assert.equal(contactMailto(), 'mailto:privacy@patternshero.com');
  assert.equal(contactMailto('AI Coach for LeetCode feedback'), 'mailto:privacy@patternshero.com?subject=AI%20Coach%20for%20LeetCode%20feedback');
});
