// node --test tools/axon-site/tests  ·  first-touch attribution of the demo form (axon/api/contact.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { attribution } = require('../../../axon/api/contact.js');

test('keeps landing page, referrer host and utm tags', () => {
  assert.deepEqual(attribution({ p: '/otel-programi-fiyatlari', r: 'www.google.com', s: 'newsletter', m: 'email', c: 'bali-dec' }),
    { landing: '/otel-programi-fiyatlari', referrer: 'www.google.com', utm_source: 'newsletter', utm_medium: 'email', utm_campaign: 'bali-dec' });
});

test('drops malformed or hostile values', () => {
  const a = attribution({ p: 'javascript:alert(1)', r: 'evil.com/<script>', s: '<b>x</b>', m: '', c: 'ok' });
  assert.deepEqual(a, { landing: '', referrer: '', utm_source: '', utm_medium: '', utm_campaign: 'ok' });
});

test('returns null when nothing usable is sent', () => {
  assert.equal(attribution(null), null);
  assert.equal(attribution('x'), null);
  assert.equal(attribution({ p: 'nope' }), null);
});
