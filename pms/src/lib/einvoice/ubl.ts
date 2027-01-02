/**
 * UBL-TR 1.2 invoice document (e-fatura / e-arşiv) built from an AXON invoice.
 *
 * What this is: the XML structure GİB defines for e-invoices (Invoice-2 namespace, profile TEMELFATURA / TICARIFATURA /
 * EARSIVFATURA, KDV and konaklama vergisi as TaxSubtotal rows). Most integrators accept this file through their API or
 * portal upload; the integrator signs it (mali mühür) and submits it to GİB.
 *
 * Honest scope: the document follows the public UBL-TR guide but is NOT validated by GİB schematron here.
 * The integrator's validation is the final authority; its error message is stored on the invoice.
 */
import type { Invoice, InvoiceLine, PropertyInvoiceSettings } from '@/types/accounting';

const esc = (v: string | number | null | undefined) =>
  String(v ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!);
const amt = (n: number) => (Math.round(n * 100) / 100).toFixed(2);
const pct = (r: number) => (Math.round(r * 10000) / 100).toString();

const UNIT_CODE: Record<InvoiceLine['unit'], string> = { ADET: 'C62', GECE: 'DAY', KG: 'KGM', LT: 'LTR', PAKET: 'PA', SAAT: 'HUR', HIZMET: 'C62' };

export type Seller = PropertyInvoiceSettings & { name: string };

export function invoiceProfile(inv: Pick<Invoice, 'doc_type'>): 'EARSIVFATURA' | 'TEMELFATURA' | null {
  return inv.doc_type === 'E_ARSIV' ? 'EARSIVFATURA' : inv.doc_type === 'E_FATURA' ? 'TEMELFATURA' : null;
}

function party(name: string, taxNumber: string | null, taxOffice: string | null, address: string | null, country: string | null, email?: string | null) {
  const id = taxNumber ?? '11111111111'; // GİB: an individual without a TC number is written as 11111111111
  const scheme = id.length === 11 ? 'TCKN' : 'VKN';
  const isPerson = scheme === 'TCKN';
  const [first, ...rest] = name.trim().split(/\s+/);
  return `
      <cac:Party>
        <cac:PartyIdentification><cbc:ID schemeID="${scheme}">${esc(id)}</cbc:ID></cac:PartyIdentification>
        ${isPerson ? '' : `<cac:PartyName><cbc:Name>${esc(name)}</cbc:Name></cac:PartyName>`}
        <cac:PostalAddress>
          <cbc:StreetName>${esc(address ?? '-')}</cbc:StreetName>
          <cbc:CitySubdivisionName>-</cbc:CitySubdivisionName>
          <cbc:CityName>-</cbc:CityName>
          <cac:Country><cbc:Name>${esc(country === 'TR' || !country ? 'Türkiye' : country)}</cbc:Name></cac:Country>
        </cac:PostalAddress>
        ${taxOffice ? `<cac:PartyTaxScheme><cac:TaxScheme><cbc:Name>${esc(taxOffice)}</cbc:Name></cac:TaxScheme></cac:PartyTaxScheme>` : ''}
        ${email ? `<cac:Contact><cbc:ElectronicMail>${esc(email)}</cbc:ElectronicMail></cac:Contact>` : ''}
        ${isPerson ? `<cac:Person><cbc:FirstName>${esc(first ?? name)}</cbc:FirstName><cbc:FamilyName>${esc(rest.join(' ') || '-')}</cbc:FamilyName></cac:Person>` : ''}
      </cac:Party>`;
}

function taxTotal(currency: string, rows: { base: number; amount: number; rate: number; code: '0015' | '0059'; name: string }[]) {
  const total = rows.reduce((s, r) => s + r.amount, 0);
  return `<cac:TaxTotal>
      <cbc:TaxAmount currencyID="${currency}">${amt(total)}</cbc:TaxAmount>
      ${rows.map((r) => `<cac:TaxSubtotal>
        <cbc:TaxableAmount currencyID="${currency}">${amt(r.base)}</cbc:TaxableAmount>
        <cbc:TaxAmount currencyID="${currency}">${amt(r.amount)}</cbc:TaxAmount>
        <cbc:Percent>${pct(r.rate)}</cbc:Percent>
        <cac:TaxCategory><cac:TaxScheme><cbc:Name>${r.name}</cbc:Name><cbc:TaxTypeCode>${r.code}</cbc:TaxTypeCode></cac:TaxScheme></cac:TaxCategory>
      </cac:TaxSubtotal>`).join('\n      ')}
    </cac:TaxTotal>`;
}

/** Builds the UBL-TR XML. Throws when the invoice is not an issued electronic sales invoice. */
export function buildUblTr(inv: Invoice, lines: InvoiceLine[], seller: Seller): string {
  const profile = invoiceProfile(inv);
  if (!profile || inv.direction !== 'SALES') throw new Error('Yalnızca e-fatura / e-arşiv satış faturası için XML üretilir.');
  if (!inv.number || !inv.provider_uuid) throw new Error('Fatura kesilmeden XML üretilemez.');
  if (!seller.tax_number || !seller.legal_name) throw new Error('Otelin unvanı ve vergi numarası eksik.');
  const cur = inv.currency;
  // invoice-level tax subtotals grouped by rate
  const vat = new Map<number, { base: number; amount: number }>();
  const lodging = new Map<number, { base: number; amount: number }>();
  for (const l of lines) {
    const v = vat.get(l.vat_rate) ?? { base: 0, amount: 0 };
    v.base += l.net_amount; v.amount += l.vat_amount; vat.set(l.vat_rate, v);
    if (l.lodging_tax_amount !== 0) {
      const k = lodging.get(l.lodging_tax_rate) ?? { base: 0, amount: 0 };
      k.base += l.net_amount; k.amount += l.lodging_tax_amount; lodging.set(l.lodging_tax_rate, k);
    }
  }
  const taxRows = [
    ...[...vat].map(([rate, x]) => ({ ...x, rate, code: '0015' as const, name: 'KDV' })),
    ...[...lodging].map(([rate, x]) => ({ ...x, rate, code: '0059' as const, name: 'KONAKLAMA VERGİSİ' }))
  ];
  const discount = lines.reduce((s, l) => s + l.discount_amount, 0);

  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>TR1.2</cbc:CustomizationID>
  <cbc:ProfileID>${profile}</cbc:ProfileID>
  <cbc:ID>${esc(inv.number)}</cbc:ID>
  <cbc:CopyIndicator>false</cbc:CopyIndicator>
  <cbc:UUID>${esc(inv.provider_uuid)}</cbc:UUID>
  <cbc:IssueDate>${esc(inv.issue_date)}</cbc:IssueDate>
  <cbc:InvoiceTypeCode>SATIS</cbc:InvoiceTypeCode>
  ${inv.notes ? `<cbc:Note>${esc(inv.notes)}</cbc:Note>` : ''}
  <cbc:DocumentCurrencyCode>${cur}</cbc:DocumentCurrencyCode>
  <cbc:LineCountNumeric>${lines.length}</cbc:LineCountNumeric>
  <cac:AccountingSupplierParty>${party(seller.legal_name, seller.tax_number, seller.tax_office, seller.address_line, 'TR')}
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>${party(inv.buyer_name, inv.buyer_tax_number, inv.buyer_tax_office, inv.buyer_address, inv.buyer_country, inv.buyer_email)}
  </cac:AccountingCustomerParty>
  ${taxTotal(cur, taxRows)}
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${cur}">${amt(inv.net_total)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${cur}">${amt(inv.net_total)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${cur}">${amt(inv.grand_total)}</cbc:TaxInclusiveAmount>
    <cbc:AllowanceTotalAmount currencyID="${cur}">${amt(discount)}</cbc:AllowanceTotalAmount>
    <cbc:PayableAmount currencyID="${cur}">${amt(inv.grand_total)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${lines.map((l) => `  <cac:InvoiceLine>
    <cbc:ID>${l.line_no}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="${UNIT_CODE[l.unit]}">${l.quantity}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${cur}">${amt(l.net_amount)}</cbc:LineExtensionAmount>
    ${l.discount_amount > 0 ? `<cac:AllowanceCharge><cbc:ChargeIndicator>false</cbc:ChargeIndicator><cbc:Amount currencyID="${cur}">${amt(l.discount_amount)}</cbc:Amount><cbc:BaseAmount currencyID="${cur}">${amt(l.net_amount + l.discount_amount)}</cbc:BaseAmount></cac:AllowanceCharge>` : ''}
    ${taxTotal(cur, [
      { base: l.net_amount, amount: l.vat_amount, rate: l.vat_rate, code: '0015', name: 'KDV' },
      ...(l.lodging_tax_amount !== 0 ? [{ base: l.net_amount, amount: l.lodging_tax_amount, rate: l.lodging_tax_rate, code: '0059' as const, name: 'KONAKLAMA VERGİSİ' }] : [])
    ])}
    <cac:Item><cbc:Name>${esc(l.description)}</cbc:Name></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="${cur}">${Number(l.unit_price).toFixed(4)}</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>`).join('\n')}
</Invoice>
`;
}
