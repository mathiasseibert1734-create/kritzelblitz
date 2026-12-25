// Löscht einmal täglich Ergebnisse, die älter als 7 Tage sind, und Lobbys nach 1 Tag.
import { getStore } from '@netlify/blobs';
export default async () => {
  for (const [name, tage] of [['runden', 7], ['lobby', 1]]) {
    const store = getStore(name);
    for (const { key } of (await store.list()).blobs) {
      const m = await store.getMetadata(key);
      if (m && Date.now() - (m.metadata.t || 0) > tage * 864e5) await store.delete(key);
    }
  }
};
export const config = { schedule: '@daily' };
