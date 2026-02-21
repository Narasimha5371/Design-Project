import db from '../database/db';

const BACKEND_URL = 'https://your-backend-url.com/api/v1/sync';

import AsyncStorage from '@react-native-async-storage/async-storage';

export async function pullAndStore(languageCode) {
  try {
    const token = await AsyncStorage.getItem('token');
    const res = await fetch(
      `${BACKEND_URL}/pull?language_code=${languageCode}`,
      {
        headers: {
          Authorization: token ? `Bearer ${token}` : undefined,
        },
      }
    );
    if (!res.ok) throw new Error('Network response not ok');
    const chapters = await res.json();

    // upsert into local DB
    db.transaction(tx => {
      chapters.forEach(chap => {
        tx.executeSql(
          `INSERT OR REPLACE INTO LocalChapters (id, title, content, language_code)
           VALUES (?, ?, ?, ?);`,
          [chap.chapter_id, chap.title, chap.content, languageCode]
        );
      });
    });

    return true;
  } catch (err) {
    console.error('pullAndStore error', err);
    return false;
  }
}
