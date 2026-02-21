import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabase('edtech.db');

// initialize tables
export const initDB = () => {
  db.transaction(tx => {
    tx.executeSql(
      `CREATE TABLE IF NOT EXISTS LocalChapters (
          id INTEGER PRIMARY KEY NOT NULL,
          title TEXT,
          content TEXT,
          language_code TEXT
      );`
    );
    tx.executeSql(
      `CREATE TABLE IF NOT EXISTS LocalClassrooms (
          id INTEGER PRIMARY KEY NOT NULL,
          name TEXT,
          description TEXT
      );`
    );
    tx.executeSql(
      `CREATE TABLE IF NOT EXISTS LocalAssignments (
          id INTEGER PRIMARY KEY NOT NULL,
          classroom_id INTEGER,
          title TEXT,
          chapter_id INTEGER
      );`
    );

    tx.executeSql(
      `CREATE TABLE IF NOT EXISTS QueuedTasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT,
          payload TEXT,
          status TEXT DEFAULT 'pending',
          created_at TEXT DEFAULT (datetime('now'))
      );`
    );

    tx.executeSql(
      `CREATE TABLE IF NOT EXISTS LocalProgress (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER,
          chapter_id INTEGER,
          progress REAL,
          version INTEGER DEFAULT 0,
          is_synced INTEGER DEFAULT 0,
          last_updated TEXT
      );`
    );
  }, (err) => {
    console.error('DB init error', err);
  });
};

export default db;
