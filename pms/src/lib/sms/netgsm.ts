/**
 * Bulk SMS through Netgsm (server-only).
 *
 *   NETGSM_USERCODE / NETGSM_PASSWORD  the hotel's Netgsm API user (entered in the server settings, never in chat)
 *   NETGSM_HEADER                      approved SMS header (başlık), e.g. the hotel name
 *
 * Without them nothing is sent (DEMO). Marketing messages (ticari) go with Netgsm's İYS filter on, so a number
 * without İYS permission is dropped by Netgsm as well; AXON already selects only guests with marketing consent.
 * Informational messages (bilgilendirme: arrival info, check-out reminder) must not contain advertising.
 * The request follows Netgsm's public REST v2 description; not certified, the first live send confirms it.
 */
type Env = Record<string, string | undefined>;
export type SmsKind = 'MARKETING' | 'INFO';
export type SmsResult = { status: 'DEMO' | 'SENT' | 'ERROR'; message: string; jobId?: string; sent: number };

/** Turkish mobile → 905XXXXXXXXX; anything else (landline, foreign) → null. */
export function normalizeTrMobile(raw: string | null | undefined): string | null {
  let d = String(raw ?? '').replace(/\D/g, '');
  if (d.startsWith('0090')) d = d.slice(2);
  if (d.length === 10 && d.startsWith('5')) d = `90${d}`;
  if (d.length === 11 && d.startsWith('05')) d = `9${d}`;
  return /^905\d{9}$/.test(d) ? d : null;
}

/** SMS parts for a Turkish text (Netgsm "TR" encoding: 155 chars single, 150 per part when longer). */
export function smsParts(text: string): number {
  const n = [...text].length;
  return n <= 155 ? 1 : Math.ceil(n / 150);
}

export function netgsmConfigured(env: Env): boolean {
  return Boolean(env.NETGSM_USERCODE && env.NETGSM_PASSWORD && env.NETGSM_HEADER);
}

export async function sendNetgsm(numbers: string[], text: string, kind: SmsKind, env: Env = process.env, fetcher: typeof fetch = fetch): Promise<SmsResult> {
  const list = [...new Set(numbers.map(normalizeTrMobile).filter((x): x is string => x !== null))];
  if (list.length === 0) return { status: 'ERROR', message: 'Gönderilecek geçerli cep numarası yok.', sent: 0 };
  if (!netgsmConfigured(env)) return { status: 'DEMO', message: `Demo: ${list.length} numaraya SMS gönderilmedi (Netgsm hesabı tanımlı değil).`, sent: 0 };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetcher(env.NETGSM_URL ?? 'https://api.netgsm.com.tr/sms/rest/v2/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Basic ${Buffer.from(`${env.NETGSM_USERCODE}:${env.NETGSM_PASSWORD}`).toString('base64')}` },
      body: JSON.stringify({ msgheader: env.NETGSM_HEADER, encoding: 'TR', iysfilter: kind === 'MARKETING' ? '11' : '0', messages: list.map((no) => ({ msg: text, no })) }),
      signal: ctrl.signal
    });
    const body = (await res.json().catch(() => ({}))) as { code?: string; jobid?: string; description?: string };
    if (res.ok && body.code === '00') return { status: 'SENT', message: `${list.length} numaraya gönderildi.`, jobId: body.jobid, sent: list.length };
    return { status: 'ERROR', message: `Netgsm hata kodu ${body.code ?? res.status}${body.description ? `: ${body.description}` : ''}`, sent: 0 };
  } catch {
    return { status: 'ERROR', message: 'Netgsm\'e ulaşılamadı.', sent: 0 };
  } finally {
    clearTimeout(timer);
  }
}
