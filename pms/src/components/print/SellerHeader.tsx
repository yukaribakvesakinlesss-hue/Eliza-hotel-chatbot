import type { Property } from '@/types/database';

/** Hotel identity block printed on every document (legal name and tax data when the hotel entered them). */
export function SellerHeader({ property, title, subtitle }: { property: Property; title: string; subtitle?: string }) {
  return (
    <header className="mb-4 flex items-start justify-between gap-4 border-b border-neutral-300 pb-3">
      <div>
        <p className="text-[17px] font-bold">{property.name}</p>
        {property.legal_name && <p className="text-[12px]">{property.legal_name}</p>}
        {property.address_line && <p className="text-[12px]">{property.address_line}</p>}
        {(property.tax_office || property.tax_number) && (
          <p className="text-[12px]">Vergi dairesi: {property.tax_office ?? '-'} · VKN: {property.tax_number ?? '-'}</p>
        )}
      </div>
      <div className="text-right">
        <p className="text-[16px] font-bold uppercase tracking-wide">{title}</p>
        {subtitle && <p className="text-[12px]">{subtitle}</p>}
      </div>
    </header>
  );
}
