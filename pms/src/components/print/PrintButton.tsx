'use client';
/** Print / close bar shown above a printable document (hidden on paper). */
export function PrintButton({ label = 'Yazdır / PDF', back = 'Kapat' }: { label?: string; back?: string }) {
  return (
    <div className="no-print mx-auto mb-3 flex max-w-[800px] justify-end gap-2">
      <button type="button" className="rounded border border-neutral-400 bg-white px-3 py-1 text-[13px] text-neutral-800" onClick={() => window.close()}>{back}</button>
      <button type="button" className="rounded bg-neutral-900 px-3 py-1 text-[13px] text-white" onClick={() => window.print()}>{label}</button>
    </div>
  );
}
