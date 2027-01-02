import type { Lang } from '@/lib/i18n/labels';

type Line = { txn_type: string; description: string | null; tax_code?: string | null; tax_rate?: number | null };

const pct = (r: number) => `${Number((r * 100).toFixed(2))}%`;

/**
 * Folio line text in the user's language. The database writes system lines in Turkish
 * ("Konaklama 23.12.2026", "KDV %10", "Tahsilat"); in English they are shown translated.
 * Free text typed by staff is shown as it was written.
 */
export function folioLineLabel(l: Line, lang: Lang): string {
  const d = l.description ?? '';
  if (lang === 'tr') return d;
  if (l.txn_type === 'TAX' && l.tax_rate != null) {
    if (l.tax_code === 'VAT') return `VAT ${pct(l.tax_rate)}`;
    if (l.tax_code === 'LODGING') return `Lodging tax ${pct(l.tax_rate)}`;
  }
  const rev = /^İptal: (.*)$/.exec(d);
  if (rev) return `Reversal: ${folioLineLabel({ ...l, description: rev[1] ?? "" }, lang)}`;
  const night = /^Konaklama (\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})$/.exec(d);
  if (night) return `Room night ${night[1]}`;
  const fixed: Record<string, string> = { Tahsilat: 'Payment', 'İade': 'Refund', 'Akşam yemeği': 'Dinner', 'Uzun konaklama indirimi %10': 'Long-stay discount 10%' };
  const vat = /^KDV %([\d.,]+)$/.exec(d);
  if (vat) return `VAT ${vat[1]}%`;
  const lodging = /^Konaklama vergisi %([\d.,]+)$/.exec(d);
  if (lodging) return `Lodging tax ${lodging[1]}%`;
  return fixed[d] ?? d;
}
