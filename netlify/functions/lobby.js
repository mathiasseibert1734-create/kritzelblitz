// Lobby: Jedes Handy meldet sich regelmäßig und bekommt zurück, wer da ist und wann die Runde startet.
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
const json = (d, status = 200) => Response.json(d, { status, headers: { 'cache-control': 'no-store' } });
const WEG = 15000, VORLAUF = 6000, MAX = 20;

export default async req => {
  if (req.method !== 'POST') return json({ fehler: 'Nicht erlaubt' }, 405);
  const k = new URL(req.url).searchParams.get('k') || '';
  if (!/^[A-Z]{4}-\d{1,3}-\d{1,2}-\d{1,2}-[1-4]$/.test(k)) return json({ fehler: 'Ungültige Lobby' }, 400);
  const text = await req.text();
  if (text.length > 500) return json({ fehler: 'Zu groß' }, 413);
  let b; try { b = JSON.parse(text); } catch { return json({ fehler: 'Kein JSON' }, 400); }
  if (typeof b?.pid !== 'string' || !/^[a-z0-9]{6,20}$/.test(b.pid)) return json({ fehler: 'Ungültig' }, 400);

  const store = getStore({ name: 'lobby', consistency: 'strong' });
  const id = createHash('sha256').update(b.pid).digest('hex').slice(0, 16), key = `${k}/da/${id}`;
  if (b.weg) { await store.delete(key); return json({ id }); }

  const keys = (await store.list({ prefix: k + '/' })).blobs.map(x => x.key);
  const meta = t => ({ metadata: { t } }), get = x => store.get(x, { type: 'json' });
  const ich = { name: String(b.name || 'Jemand').slice(0, 20), s: ['neu', 'bereit', 'spielt', 'fertig'].includes(b.s) ? b.s : 'neu', t: Date.now() };
  const andere = (await Promise.all(keys.filter(x => x.startsWith(k + '/da/') && x !== key).slice(0, 60).map(async x => {
    const p = await get(x); return p && Date.now() - p.t < WEG && { id: x.split('/')[2], name: p.name, s: p.s };
  }))).filter(Boolean);
  if (andere.length >= MAX) return json({ fehler: 'Lobby voll' }, 409);
  await store.setJSON(key, ich, meta(ich.t));

  let runde = Math.max(0, ...keys.filter(x => x.startsWith(k + '/start/')).map(x => +x.split('/')[2]));
  // Drücken zwei gleichzeitig auf Start, zählt nur der erste Eintrag.
  if (Number(b.start) === runde + 1 && runde < 999) {
    runde++; await store.setJSON(`${k}/start/${runde}`, { at: Date.now() + VORLAUF }, { onlyIfNew: true, ...meta(Date.now()) });
  }
  const start = runde ? { runde, at: (await get(`${k}/start/${runde}`))?.at || 0 } : null;
  return json({ id, jetzt: Date.now(), start, da: [{ id, name: ich.name, s: ich.s }, ...andere].sort((x, y) => x.id < y.id ? -1 : 1) });
};
export const config = { path: '/api/lobby', rateLimit: { windowSize: 60, windowLimit: 600, aggregateBy: ['ip', 'domain'] } };
