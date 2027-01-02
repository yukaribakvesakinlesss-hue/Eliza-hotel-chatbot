/**
 * e-fatura / e-arşiv sender (server-only).
 *
 * The hotel signs its own contract with a GİB-licensed integrator (özel entegratör) and enters the integrator's
 * API address and key in the AXON server settings (environment). AXON never stores the key in the database and
 * the browser never sees it.
 *
 *   EINVOICE_API_URL   integrator REST endpoint that accepts a UBL-TR XML document (POST, application/xml)
 *   EINVOICE_API_KEY   integrator API key (sent as "Authorization: Bearer …")
 *
 * Without both, or with provider DEMO, nothing leaves the server and the result is DEMO.
 * Honest scope: integrators differ (REST/SOAP, field names). This generic sender fits integrators with a plain
 * "upload UBL XML" REST call; others need a small adapter of their own, written against their documentation.
 */
export type SendResult = { status: 'DEMO' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'ERROR'; message: string; providerNumber?: string };
type Env = Record<string, string | undefined>;

export async function sendUbl(xml: string, provider: string, env: Env = process.env, fetcher: typeof fetch = fetch): Promise<SendResult> {
  const url = env.EINVOICE_API_URL;
  const key = env.EINVOICE_API_KEY;
  if (provider === 'DEMO' || !url || !key) {
    return { status: 'DEMO', message: 'Demo: fatura entegratöre gönderilmedi (entegratör adresi ve anahtarı tanımlı değil).' };
  }
  if (!/^https:\/\//.test(url)) return { status: 'ERROR', message: 'Entegratör adresi https ile başlamalı.' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetcher(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/xml; charset=utf-8', Authorization: `Bearer ${key}` },
      body: xml,
      signal: ctrl.signal
    });
    const text = (await res.text().catch(() => '')).slice(0, 2000);
    let body: Record<string, unknown> = {};
    try { body = JSON.parse(text) as Record<string, unknown>; } catch { /* plain text answer */ }
    const msg = String(body.message ?? body.error ?? text ?? '').slice(0, 400) || `HTTP ${res.status}`;
    const num = typeof body.invoiceNumber === 'string' ? body.invoiceNumber : typeof body.number === 'string' ? body.number : undefined;
    if (res.status >= 200 && res.status < 300) return { status: 'SENT', message: msg || 'Entegratör faturayı aldı.', providerNumber: num };
    if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) return { status: 'REJECTED', message: msg };
    return { status: 'ERROR', message: `Entegratör geçici hata verdi (${res.status}); tekrar deneyin.` };
  } catch (e) {
    return { status: 'ERROR', message: e instanceof Error && e.name === 'AbortError' ? 'Entegratör 20 saniyede yanıt vermedi.' : 'Entegratöre ulaşılamadı.' };
  } finally {
    clearTimeout(timer);
  }
}
