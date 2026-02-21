import db from '../database/db';

const BACKEND_URL = 'https://your-backend-url.com/api/v1/sync';

import AsyncStorage from '@react-native-async-storage/async-storage';

export async function pushProgress() {
  try {
    const token = await AsyncStorage.getItem('token');
    const userId = await AsyncStorage.getItem('userId');

    // read unsynced items with timestamps
    const items = [];
    await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT chapter_id, progress, version, last_updated FROM LocalProgress WHERE user_id=? AND is_synced = 0;',
          [userId],
          (_, { rows }) => {
            for (let row of rows._array) {
              items.push(row);
            }
            resolve();
          },
          (t, err) => {
            console.error('push read error', err);
            reject(err);
          }
        );
      });
    });

    if (items.length === 0) return true;

    // send in batches of 20
    const batchSize = 20;
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize).map(it => ({
        chapter_id: it.chapter_id,
        progress: it.progress,
        version: it.version,
        last_updated: it.last_updated,
      }));
      const res = await fetch(`${BACKEND_URL}/push`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        body: JSON.stringify({ items: batch }),
      });
      if (!res.ok) {
        throw new Error('push failed');
      }
      const data = await res.json();
      // server returns canonical items
      if (data.items) {
        db.transaction(tx => {
          data.items.forEach(it => {
            tx.executeSql(
              `UPDATE LocalProgress SET progress=?, version=?, last_updated=?, is_synced=1
               WHERE user_id=? AND chapter_id=?;`,
              [it.progress, it.version || 0, it.last_updated, userId, it.chapter_id]
            );
          });
        });
      }
    }
    return true;
  } catch (err) {
    console.error('pushProgress error', err);
    return false;
  }
}
