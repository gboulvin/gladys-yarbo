import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the account, strips trailing slashes and coerces numbers', () => {
  const config = normalizeConfig({
    email: ' a@b.fr ',
    password: 'pw',
    api_base_url: 'https://x.test//',
    poll_frequency: '600',
  });
  assert.equal(config.email, 'a@b.fr');
  assert.equal(config.api_base_url, 'https://x.test');
  assert.equal(config.poll_frequency, 600);
});

test('isConfigured needs the account and the API address', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ email: 'a', password: 'b' })), false);
  assert.equal(
    isConfigured(normalizeConfig({ email: 'a', password: 'b', api_base_url: 'https://x.test' })),
    true,
  );
});
