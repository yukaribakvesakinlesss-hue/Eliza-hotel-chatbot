'use client';
import { useState } from 'react';
import { usePreferences } from '@/components/Preferences';

type Preview = { recipients: number; skipped: number; parts: number };
const AUD = {
  MARKETING_CONSENT: ['Pazarlama izni veren misafirler (ticari)', 'Guests with marketing consent (commercial)'],
  IN_HOUSE: ['Şu an konaklayanlar (bilgilendirme)', 'In-house guests (informational)'],
  ARRIVALS_TOMORROW: ['Yarın gelecekler (bilgilendirme)', 'Arriving tomorrow (informational)'],
  DEPARTURES_TODAY: ['Bugün çıkış yapacaklar (bilgilendirme)', 'Departing today (informational)']
} as const;
type Audience = keyof typeof AUD;

/** Toplu SMS (owners / managers). Preview first: the count comes from the database, nothing is sent until "Gönder". */
export function SmsPanel({ propertyId, demo }: { propertyId: string; demo: boolean }) {
  const { lang } = usePreferences();
  const tr = lang === 'tr';
  const [audience, setAudience] = useState<Audience>('IN_HOUSE');
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const call = async (send: boolean) => {
    setBusy(true); setError(null); setNotice(null);
    try {
      const res = await fetch('/api/sms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ propertyId, audience, message, send }) });
      const d = (await res.json().catch(() => null)) as { preview?: Preview; result?: { status: string; message: string }; error?: { message?: string } } | null;
      if (d?.preview) setPreview(d.preview);
      if (!res.ok) setError(d?.result?.message ?? d?.error?.message ?? (tr ? 'İşlem başarısız.' : 'Failed.'));
      else if (d?.result) setNotice(d.result.message);
    } catch {
      setError(tr ? 'Sunucuya ulaşılamadı.' : 'Server unreachable.');
    }
    setBusy(false);
  };

  return (
    <section className="card mx-auto mt-6 max-w-5xl p-4">
      <h2 className="mb-1 font-display text-[15px] font-semibold text-ink">{tr ? 'Toplu SMS' : 'Bulk SMS'}</h2>
      <p className="mb-3 text-[12px] text-mist">{tr
        ? 'Ticari mesajlar yalnızca pazarlama izni veren misafirlere ve İYS filtresiyle gider; ret yolu (ör. "Almamak için RET yazıp gönderin") zorunludur. Bilgilendirme mesajlarına reklam eklemeyin. Netgsm hesabı otel adına açılır.'
        : 'Commercial messages go only to guests with marketing consent, filtered by İYS, and must include an opt-out. Informational messages must not advertise.'}</p>
      {demo ? <p className="tone tone-amber rounded-xl px-3 py-2 text-[12.5px]">{tr ? 'Demo modunda SMS gönderilmez.' : 'No SMS in demo mode.'}</p> : (
        <div className="grid gap-2">
          <select className="field py-1.5 text-[13px]" value={audience} onChange={(e) => { setAudience(e.target.value as Audience); setPreview(null); }}>
            {(Object.keys(AUD) as Audience[]).map((k) => <option key={k} value={k}>{AUD[k][tr ? 0 : 1]}</option>)}
          </select>
          <textarea className="field min-h-[90px] text-[13px]" maxLength={600} value={message} onChange={(e) => { setMessage(e.target.value); setPreview(null); }}
            placeholder={tr ? 'Mesajınız…' : 'Your message…'} />
          <p className="text-[11.5px] text-mist">{[...message].length} / 600 {tr ? 'karakter' : 'chars'}{preview ? ` · ${preview.parts} SMS ${tr ? 'boyu' : 'parts'} · ${preview.recipients} ${tr ? 'alıcı' : 'recipients'}${preview.skipped ? ` · ${preview.skipped} ${tr ? 'geçersiz/yabancı numara atlandı' : 'skipped'}` : ''}` : ''}</p>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-line" disabled={busy || message.trim().length < 5} onClick={() => void call(false)}>{tr ? 'Önizle (kaç kişiye?)' : 'Preview'}</button>
            <button type="button" className="btn-gold" disabled={busy || !preview || preview.recipients === 0}
              onClick={() => { if (window.confirm(tr ? `${preview?.recipients} kişiye SMS gönderilsin mi?` : `Send to ${preview?.recipients}?`)) void call(true); }}>
              {busy ? '…' : tr ? 'Gönder' : 'Send'}
            </button>
          </div>
        </div>
      )}
      {notice && <p role="status" className="tone tone-green mt-2 rounded-xl px-3 py-2 text-[12.5px]">✓ {notice}</p>}
      {error && <p role="alert" className="tone tone-rose mt-2 rounded-xl px-3 py-2 text-[12.5px]">{error}</p>}
    </section>
  );
}
