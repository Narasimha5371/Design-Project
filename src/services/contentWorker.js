import db from '../database/db';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = 'https://your-backend-url.com/api/v1/content';
// other endpoints for teacher operations
const TEACHER_URL = 'https://your-backend-url.com/api/v1/teacher';

export async function generateContent(inputText) {
  // try network, if fails queue
  try {
    const token = await AsyncStorage.getItem('token');
    const res = await fetch(`${BACKEND_URL}/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
      },
      body: JSON.stringify({ input_text: inputText }),
    });
    if (!res.ok) throw new Error('network error');
    const data = await res.json();
    return data.data;
  } catch (err) {
    // queue for later
    queueTask('generate', { input_text: inputText });
    return { queued: true };
  }
}

export function queueTask(type, payload) {
  db.transaction(tx => {
    tx.executeSql(
      `INSERT INTO QueuedTasks (type, payload) VALUES (?, ?);`,
      [type, JSON.stringify(payload)]
    );
  });
}

export async function processQueue() {
  const token = await AsyncStorage.getItem('token');
  db.transaction(tx => {
    tx.executeSql(
      "SELECT id, type, payload FROM QueuedTasks WHERE status='pending';",
      [],
      async (_, { rows }) => {
        for (let r of rows._array) {
          try {
            const body = JSON.parse(r.payload);
            let endpoint = null;
            let options = {};
            switch (r.type) {
              case 'generate':
                endpoint = `${BACKEND_URL}/generate`;
                options = {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: token ? `Bearer ${token}` : undefined,
                  },
                  body: JSON.stringify(body),
                };
                break;
              case 'create_classroom':
                endpoint = `${TEACHER_URL}/classrooms`;
                options = {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: token ? `Bearer ${token}` : undefined,
                  },
                  body: JSON.stringify(body),
                };
                break;
              case 'enroll':
                endpoint = `${TEACHER_URL}/classrooms/${body.class_id}/enroll`;
                options = {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: token ? `Bearer ${token}` : undefined,
                  },
                  body: JSON.stringify({ user_id: body.user_id, role: body.role }),
                };
                break;
              case 'assign':
                endpoint = `${TEACHER_URL}/classrooms/${body.class_id}/assign`;
                options = {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: token ? `Bearer ${token}` : undefined,
                  },
                  body: JSON.stringify({ title: body.title, chapter_id: body.chapter_id }),
                };
                break;
              default:
                break;
            }
            if (endpoint) {
              const res = await fetch(endpoint, options);
              if (res.ok) {
                tx.executeSql(`UPDATE QueuedTasks SET status='done' WHERE id=?;`, [r.id]);
              }
            }
          } catch (e) {
            console.error('queue process error', e);
          }
        }
      }
    );
  });
}
