import AsyncStorage from '@react-native-async-storage/async-storage';
import db from '../database/db';

const BASE = 'https://your-backend-url.com/api/v1/teacher';

export async function listClassrooms() {
  const token = await AsyncStorage.getItem('token');
  try {
    const res = await fetch(`${BASE}/classrooms`, {
      headers: {
        Authorization: token ? `Bearer ${token}` : undefined,
      },
    });
    if (!res.ok) throw new Error('Failed to fetch classrooms');
    const data = await res.json();
    // cache locally
    db.transaction(tx => {
      tx.executeSql('DELETE FROM LocalClassrooms;');
      data.forEach(c => {
        tx.executeSql(
          `INSERT OR REPLACE INTO LocalClassrooms (id, name, description) VALUES (?, ?, ?);`,
          [c.id, c.name, c.description]
        );
      });
    });
    return data;
  } catch (err) {
    console.error('listClassrooms error, falling back to cache', err);
    // read from local DB
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql('SELECT * FROM LocalClassrooms;', [], (_, { rows }) => {
          resolve(rows._array);
        });
      }, reject);
    });
  }
}

export async function getClassroom(classId) {
  const token = await AsyncStorage.getItem('token');
  try {
    const res = await fetch(`${BASE}/classrooms/${classId}`, {
      headers: {
        Authorization: token ? `Bearer ${token}` : undefined,
      },
    });
    if (!res.ok) throw new Error('Failed to fetch classroom');
    const data = await res.json();
    // cache assignments locally
    db.transaction(tx => {
      tx.executeSql('DELETE FROM LocalAssignments WHERE classroom_id=?;', [classId]);
      (data.assignments || []).forEach(a => {
        tx.executeSql(
          `INSERT OR REPLACE INTO LocalAssignments (id, classroom_id, title, chapter_id) VALUES (?, ?, ?, ?);`,
          [a.id, classId, a.title, a.chapter_id]
        );
      });
    });
    return data;
  } catch (err) {
    console.error('getClassroom error, falling back to cache', err);
    // read from cache
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM LocalClassrooms WHERE id=?;', [classId],
          (_, { rows }) => {
            const cls = rows._array[0];
            if (!cls) {
              reject(new Error('no local data'));
              return;
            }
            tx.executeSql(
              'SELECT * FROM LocalAssignments WHERE classroom_id=?;', [classId],
              (_, { rows: rows2 }) => {
                resolve({
                  id: cls.id,
                  name: cls.name,
                  description: cls.description,
                  assignments: rows2._array,
                  members: [], // membership isn't cached locally
                });
              }
            );
          }
        );
      }, reject);
    });
  }
}

export async function createClassroom(name, description) {
  const token = await AsyncStorage.getItem('token');
  const res = await fetch(`${BASE}/classrooms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
    },
    body: JSON.stringify({ name, description }),
  });
  if (!res.ok) throw new Error('Failed to create classroom');
  return await res.json();
}

export async function enrollUser(classId, userId, role = 'student') {
  const token = await AsyncStorage.getItem('token');
  const res = await fetch(`${BASE}/classrooms/${classId}/enroll`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
    },
    body: JSON.stringify({ user_id: userId, role }),
  });
  if (!res.ok) throw new Error('Failed to enroll user');
  return await res.json();
}

export async function assignToClass(classId, title, chapterId) {
  const token = await AsyncStorage.getItem('token');
  const res = await fetch(`${BASE}/classrooms/${classId}/assign`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
    },
    body: JSON.stringify({ title, chapter_id: chapterId }),
  });
  if (!res.ok) throw new Error('Failed to assign');
  return await res.json();
}