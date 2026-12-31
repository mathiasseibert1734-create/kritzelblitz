// Rangliste: GET liefert alle Ergebnisse einer Runde, POST speichert das eigene.
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
const json = (d, status = 200) => Response.json(d, { status, headers: { 'cache-control': 'no-store' } });
const num = (v, max) => Math.min(max, Math.max(0, Number(v) || 0));

export default async req => {
  const k = new URL(req.url).searchParams.get('k') || '';
  if (!/^[A-Z]{4}-\d{1,3}-\d{1,2}-\d{1,2}-[1-4]-\d{1,3}$/.test(k)) return json({ fehler: 'Ungültige Runde' }, 400);
  const store = getStore({ name: 'runden', consistency: 'strong' });
  const keys = (await store.list({ prefix: k + '/' })).blobs.map(b => b.key).slice(0, 50);

  if (req.method === 'POST') {
    const text = await req.text();
    if (text.length > 300000) return json({ fehler: 'Zu groß' }, 413);
    let b; try { b = JSON.parse(text); } catch { return json({ fehler: 'Kein JSON' }, 400); }
    if (typeof b?.pid !== 'string' || !/^[a-z0-9]{6,20}$/.test(b.pid)) return json({ fehler: 'Ungültig' }, 400);
    // Die geheime Geräte-ID wird nie herausgegeben, nur ihr Hash. So kann niemand fremde Ergebnisse überschreiben.
    const id = createHash('sha256').update(b.pid).digest('hex').slice(0, 16), key = `${k}/${id}`;
    if (keys.length >= 50 && !keys.includes(key)) return json({ fehler: 'Runde voll' }, 409);
    const row = { name: String(b.name || 'Jemand').slice(0, 20), h: num(b.h, 40), n: num(b.n, 40),
      res: String(b.res || '{}').slice(0, 2000), pics: String(b.pics || '[]') };
    await store.setJSON(key, row, { metadata: { t: Date.now() } });
    return json({ id });
  }
  if (req.method !== 'GET') return json({ fehler: 'Nicht erlaubt' }, 405);
  const rows = await Promise.all(keys.map(async key => {
    const r = await store.get(key, { type: 'json' }); return r && { id: key.split('/')[1], ...r };
  }));
  return json(rows.filter(Boolean));
};
export const config = { path: '/api/runde', rateLimit: { windowSize: 60, windowLimit: 300, aggregateBy: ['ip', 'domain'] } };
