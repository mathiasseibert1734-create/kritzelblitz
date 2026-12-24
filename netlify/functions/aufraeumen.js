// Löscht einmal täglich Ergebnisse, die älter als 7 Tage sind.
import { getStore } from '@netlify/blobs';
export default async () => {
  const store = getStore('runden');
  for (const { key } of (await store.list()).blobs) {
    const m = await store.getMetadata(key);
    if (m && Date.now() - (m.metadata.t || 0) > 7 * 864e5) await store.delete(key);
  }
};
export const config = { schedule: '@daily' };
