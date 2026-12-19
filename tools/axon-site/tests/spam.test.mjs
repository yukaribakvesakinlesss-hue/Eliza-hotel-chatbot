// node --test tools/axon-site/tests  ·  content spam filter of the demo form (axon/api/contact.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { spamReason } = require('../../../axon/api/contact.js');
const base = { name: 'Ayşe Yılmaz', email: 'ayse@otel.com', hotel: 'Deniz Otel', whatsapp: '', message: '' };

test('the 18.12 "Tourist" catalogue pitch is blocked', () => {
  const d = { ...base, name: 'Oliver Grant', email: 'oliver@touristsector.com', hotel: 'Tourist', whatsapp: '+12015550123',
    message: 'Hi there,\n\nWe run Tourist, a travel catalogue, and would like to add your business. It is free for you, with no commission.\n\nSend "yes" to oliver@touristsector.com and I will do it for you. Or add it yourself here: touristsector.com\n\nOliver' };
  assert.ok(spamReason(d));
});

test('fake 555-01xx phone alone is blocked', () => {
  assert.equal(spamReason({ ...base, whatsapp: '+1 (201) 555-0123' }), 'fake_phone');
});

test('genuine hotel requests pass', () => {
  assert.equal(spamReason(base), '');
  assert.equal(spamReason({ ...base, whatsapp: '+90 532 555 01 23', message: 'Merhaba, 12 odalı otelimiz var. Booking ve WhatsApp rezervasyonlarını tek yerde görmek istiyoruz. Sitemiz denizotel.com' }), '');
  assert.equal(spamReason({ ...base, email: 'info@villa.gr', hotel: 'Villa Eleni', message: 'We have 8 rooms in Naxos and take bookings by email and Booking.com. Is there a free trial?' }), '');
});
