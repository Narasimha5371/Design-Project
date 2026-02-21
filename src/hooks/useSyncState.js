import { useState, useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import db from '../database/db';
import { useSyncEffect } from './useSyncEffect';

// accepts only languageCode; sync helpers read user info themselves
export function useSyncState(languageCode) {
  const [status, setStatus] = useState('Offline');

  // kick off push/pull when connectivity returns
  useSyncEffect(languageCode);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const online = state.isConnected && state.isInternetReachable;
      if (!online) {
        setStatus('Offline');
      } else {
        // check if any unsynced items or queued tasks
        db.transaction(tx => {
          tx.executeSql(
            'SELECT COUNT(*) as cnt FROM LocalProgress WHERE is_synced = 0;',
            [],
            (_, { rows }) => {
              const cnt = rows._array[0].cnt;
              tx.executeSql(
                "SELECT COUNT(*) as qcnt FROM QueuedTasks WHERE status='pending';",
                [],
                (_, { rows: rows2 }) => {
                  const qcnt = rows2._array[0].qcnt;
                  setStatus(cnt > 0 || qcnt > 0 ? 'Syncing' : 'Online');
                }
              );
            },
            (t, err) => {
              console.error('query error', err);
            }
          );
        });
      }
    });

    return () => unsubscribe();
  }, []);

  return status;
}
