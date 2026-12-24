import { describe, expect, it } from 'vitest';
import { folioLineLabel } from '@/lib/finance/line-label';

describe('folioLineLabel', () => {
  it('keeps Turkish text in Turkish', () => {
    expect(folioLineLabel({ txn_type: 'PAYMENT', description: 'Tahsilat' }, 'tr')).toBe('Tahsilat');
  });
  it('translates system lines to English', () => {
    expect(folioLineLabel({ txn_type: 'TAX', description: 'KDV %10', tax_code: 'VAT', tax_rate: 0.1 }, 'en')).toBe('VAT 10%');
    expect(folioLineLabel({ txn_type: 'TAX', description: 'Konaklama vergisi %2', tax_code: 'LODGING', tax_rate: 0.02 }, 'en')).toBe('Lodging tax 2%');
    expect(folioLineLabel({ txn_type: 'ROOM_CHARGE', description: 'Konaklama 23.12.2026' }, 'en')).toBe('Room night 23.12.2026');
    expect(folioLineLabel({ txn_type: 'PAYMENT', description: 'Tahsilat' }, 'en')).toBe('Payment');
    expect(folioLineLabel({ txn_type: 'ROOM_CHARGE', description: 'İptal: Konaklama 2026-12-23' }, 'en')).toBe('Reversal: Room night 2026-12-23');
  });
  it('leaves staff-typed text alone', () => {
    expect(folioLineLabel({ txn_type: 'EXTRA', description: 'Minibar' }, 'en')).toBe('Minibar');
    expect(folioLineLabel({ txn_type: 'EXTRA', description: 'Transfer to airport' }, 'en')).toBe('Transfer to airport');
  });
});
