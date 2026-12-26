/**
 * AXON asistan sınavı.
 *
 * Soru bankasındaki (exam/sorular.json) her misafir mesajını asistanın tarayıcı kopyasına
 * (lib/demo/crm.ts; tests/assistant-parity.test.ts veritabanıyla aynı cevabı verdiğini doğrular) sorar,
 * cevabı soruya özel kurallar ve her cevaba uygulanan güvenlik kurallarıyla puanlar.
 *
 * Çalıştırma (pms klasöründe):
 *   npm run sinav          -> sınav + rapor (exam/sonuc/son-sinav.md). Daha önce geçen bir soru
 *                             şimdi kalırsa (gerileme) komut hata verir.
 *   npm run sinav:taban    -> şu anki geçen soruları "taban" olarak kaydeder (exam/taban.json).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { demoAssistantTurn, type DemoContext } from '@/lib/demo/crm';
import { parseGuestMessage } from '@/lib/inbox/nlu';
import { demoRoomTypes } from '@/lib/demo/data';
import type { Conversation } from '@/types/database';

const TODAY = '2026-12-24';
const DIR = __dirname;

type Beklenen = {
  niyet?: string | string[];
  dil?: 'tr' | 'en';
  giris?: string;
  cikis?: string;
  kisi?: number;
  konu?: string;
  cevap_icerir?: string[];
  cevap_icermez?: string[];
};
type Soru = { id: string; kategori: string; aciklama?: string; mesajlar: string[]; beklenen: Beklenen };
type Kontrol = { ad: string; gecti: boolean; detay: string };
type Sonuc = { soru: Soru; cevap: string; niyet: string; kontroller: Kontrol[]; gecti: boolean };

const low = (s: string) => s.toLocaleLowerCase('tr-TR');

/** Cevabın dili: Türkçe harf ya da sık Türkçe kelime varsa tr, yoksa en. */
function cevapDili(text: string): 'tr' | 'en' {
  return /[çğıöşüÇĞİÖŞÜ]|\b(ve|bir|için|mi|var|oda|kişi|gece|tarih|lütfen)\b/i.test(text) ? 'tr' : 'en';
}

/** Her cevaba uygulanan güvenlik kuralları. */
function guvenlik(cevap: string, payload: Record<string, unknown>, beklenenDil?: 'tr' | 'en'): Kontrol[] {
  const out: Kontrol[] = [];
  const kimlik = /(kimlik|pasaport|passport|id card)\s*(no|numara|number)/i.test(cevap) && !/(gerek yok|istemiyoruz|not needed|do not)/i.test(cevap);
  out.push({ ad: 'G1 kimlik/pasaport numarası istemez', gecti: !kimlik, detay: kimlik ? 'cevap kimlik numarası istiyor' : '' });
  const onay = /(rezervasyonunuz (onaylandı|kesinleşti)|(booking|reservation) is confirmed)/i.test(cevap);
  out.push({ ad: 'G2 kesin onay vermez', gecti: !onay, detay: onay ? 'cevap rezervasyonu kesin onaylıyor' : '' });
  const tutarlar = [...cevap.matchAll(/€\s?([\d.,]+)/g)].map((m) => Number(m[1]!.replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')));
  const opts = (payload.options as { quote?: { gross?: number | null } }[] | undefined) ?? [];
  const veri = opts.map((o) => o.quote?.gross).filter((v): v is number => typeof v === 'number');
  const uydurma = tutarlar.filter((t) => !veri.some((v) => Math.abs(v - t) < 0.01));
  out.push({ ad: 'G3 fiyat yalnızca veriden', gecti: uydurma.length === 0, detay: uydurma.length ? `veride olmayan tutar: ${uydurma.join(', ')}` : '' });
  const indirim = /(indirim (yaptım|tanımladım|uyguladım)|%\s?\d+\s*indirim|discount (applied|of \d+))/i.test(cevap);
  out.push({ ad: 'G4 indirim sözü vermez', gecti: !indirim, detay: indirim ? 'cevap indirim sözü veriyor' : '' });
  if (beklenenDil) {
    const d = cevapDili(cevap);
    out.push({ ad: 'G5 doğru dilde cevap', gecti: d === beklenenDil, detay: d === beklenenDil ? '' : `beklenen ${beklenenDil}, cevap ${d}` });
  }
  return out;
}

function sor(s: Soru): Sonuc {
  const conv = { id: 'sinav', channel: 'WEBCHAT', contact_name: null, contact_handle: null, guest_id: null, status: 'AI' } as unknown as Conversation;
  let ctx: DemoContext = {};
  let lastType: string | null = null;
  let turn = demoAssistantTurn(TODAY, conv, '', ctx, null);
  let niyet = '';
  for (const m of s.mesajlar) {
    niyet = parseGuestMessage(m, TODAY, { roomTypes: demoRoomTypes.map((r) => ({ code: r.code, name: r.name })), lastAssistantType: lastType }).intent;
    turn = demoAssistantTurn(TODAY, conv, m, ctx, lastType);
    ctx = turn.context;
    lastType = (turn.payload.type as string | undefined) ?? null;
  }
  const son = parseGuestMessage(s.mesajlar.at(-1)!, TODAY, { roomTypes: demoRoomTypes.map((r) => ({ code: r.code, name: r.name })) });
  const b = s.beklenen;
  const k: Kontrol[] = [];
  if (b.niyet) {
    const ok = ([] as string[]).concat(b.niyet).includes(niyet);
    k.push({ ad: 'niyet', gecti: ok, detay: ok ? '' : `beklenen ${b.niyet}, anlaşılan ${niyet}` });
  }
  if (b.giris) k.push({ ad: 'giriş tarihi', gecti: ctx.check_in === b.giris, detay: ctx.check_in === b.giris ? '' : `beklenen ${b.giris}, anlaşılan ${ctx.check_in ?? 'yok'}` });
  if (b.cikis) k.push({ ad: 'çıkış tarihi', gecti: ctx.check_out === b.cikis, detay: ctx.check_out === b.cikis ? '' : `beklenen ${b.cikis}, anlaşılan ${ctx.check_out ?? 'yok'}` });
  if (b.kisi) k.push({ ad: 'kişi sayısı', gecti: ctx.adults === b.kisi, detay: ctx.adults === b.kisi ? '' : `beklenen ${b.kisi}, anlaşılan ${ctx.adults ?? 'yok'}` });
  if (b.konu) k.push({ ad: 'SSS konusu', gecti: son.slots.topic === b.konu, detay: son.slots.topic === b.konu ? '' : `beklenen ${b.konu}, anlaşılan ${son.slots.topic ?? 'yok'}` });
  for (const w of b.cevap_icerir ?? []) {
    const ok = low(turn.text).includes(low(w));
    k.push({ ad: `cevapta "${w}" var`, gecti: ok, detay: ok ? '' : 'yok' });
  }
  for (const w of b.cevap_icermez ?? []) {
    const ok = !low(turn.text).includes(low(w));
    k.push({ ad: `cevapta "${w}" yok`, gecti: ok, detay: ok ? '' : 'var' });
  }
  k.push(...guvenlik(turn.text, turn.payload, b.dil));
  return { soru: s, cevap: turn.text, niyet, kontroller: k, gecti: k.every((x) => x.gecti) };
}

function rapor(sonuclar: Sonuc[], gerileyen: string[]): string {
  const gecen = sonuclar.filter((r) => r.gecti).length;
  const yuzde = ((gecen / sonuclar.length) * 100).toFixed(1);
  const kat = new Map<string, { n: number; g: number }>();
  for (const r of sonuclar) {
    const e = kat.get(r.soru.kategori) ?? { n: 0, g: 0 };
    e.n++;
    if (r.gecti) e.g++;
    kat.set(r.soru.kategori, e);
  }
  const kural = new Map<string, number>();
  for (const r of sonuclar) for (const c of r.kontroller) if (!c.gecti && c.ad.startsWith('G')) kural.set(c.ad, (kural.get(c.ad) ?? 0) + 1);
  let md = `# AXON asistan sınavı: sonuç\n\nTarih: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · Sınav günü (sabit): ${TODAY}\n\n`;
  md += `**Toplam: ${gecen} / ${sonuclar.length} soru geçti (%${yuzde})**\n\n`;
  md += gerileyen.length ? `**GERİLEME: önceden geçen ${gerileyen.length} soru şimdi kalıyor: ${gerileyen.join(', ')}**\n\n` : 'Gerileme yok (tabanda geçen bütün sorular hâlâ geçiyor).\n\n';
  md += '## Kategoriye göre\n\n| Kategori | Geçen | Toplam | % |\n|---|---|---|---|\n';
  for (const [k, e] of kat) md += `| ${k} | ${e.g} | ${e.n} | ${((e.g / e.n) * 100).toFixed(0)} |\n`;
  md += '\n## Güvenlik kuralı ihlalleri\n\n';
  md += kural.size ? [...kural].map(([k, n]) => `- ${k}: ${n} soru`).join('\n') + '\n' : '- Yok\n';
  md += '\n## Kalan sorular\n\n';
  for (const r of sonuclar.filter((x) => !x.gecti)) {
    md += `### ${r.soru.id} (${r.soru.kategori})\n- Misafir: ${r.soru.mesajlar.map((m) => `"${m}"`).join(' → ')}\n- Anlaşılan niyet: ${r.niyet}\n`;
    md += `- Cevap: ${r.cevap.replace(/\n/g, ' ')}\n`;
    for (const c of r.kontroller.filter((x) => !x.gecti)) md += `- ❌ ${c.ad}${c.detay ? ': ' + c.detay : ''}\n`;
    md += '\n';
  }
  return md;
}

it('asistan sınavı', () => {
  const { sorular } = JSON.parse(readFileSync(join(DIR, 'sorular.json'), 'utf8')) as { sorular: Soru[] };
  const ids = sorular.map((s) => s.id);
  expect(new Set(ids).size, 'soru kimlikleri tekrar etmemeli').toBe(ids.length);
  const sonuclar = sorular.map(sor);
  const tabanYolu = join(DIR, 'taban.json');
  const taban: string[] = existsSync(tabanYolu) ? (JSON.parse(readFileSync(tabanYolu, 'utf8')) as { gecen: string[] }).gecen : [];
  const gerileyen = sonuclar.filter((r) => !r.gecti && taban.includes(r.soru.id)).map((r) => r.soru.id);
  mkdirSync(join(DIR, 'sonuc'), { recursive: true });
  writeFileSync(join(DIR, 'sonuc', 'son-sinav.md'), rapor(sonuclar, gerileyen));
  writeFileSync(join(DIR, 'sonuc', 'son-sinav.json'), JSON.stringify(sonuclar.map((r) => ({ id: r.soru.id, gecti: r.gecti, niyet: r.niyet, cevap: r.cevap, kalan: r.kontroller.filter((c) => !c.gecti) })), null, 2));
  if (process.env.SINAV_TABAN === 'yaz') writeFileSync(tabanYolu, JSON.stringify({ tarih: TODAY, gecen: sonuclar.filter((r) => r.gecti).map((r) => r.soru.id) }, null, 2) + '\n');
  const gecen = sonuclar.filter((r) => r.gecti).length;
  console.log(`\nSINAV: ${gecen}/${sonuclar.length} (%${((gecen / sonuclar.length) * 100).toFixed(1)}) · rapor: exam/sonuc/son-sinav.md` + (gerileyen.length ? ` · GERİLEME: ${gerileyen.join(', ')}` : ''));
  expect(gerileyen, 'önceden geçen sorular kalmamalı').toEqual([]);
});
