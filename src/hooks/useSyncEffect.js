import { useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { pushProgress } from '../services/pushWorker';
import { pullAndStore } from '../services/syncWorker';
import { processQueue } from '../services/contentWorker';

// triggers push/pull whenever connectivity is restored
export function useSyncEffect(languageCode) {
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      if (state.isConnected && state.isInternetReachable) {
        (async () => {
          await pushProgress();
          await pullAndStore(languageCode);
          await processQueue();
        })();
      }
    });
    return () => unsubscribe();
  }, [languageCode]);
}
