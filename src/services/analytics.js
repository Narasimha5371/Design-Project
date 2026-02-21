import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = 'https://your-backend-url.com/api/v1/analytics';

export async function logEvent(eventType, payload = null) {
  try {
    const token = await AsyncStorage.getItem('token');
    await fetch(`${BACKEND_URL}/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
      },
      body: JSON.stringify({ event_type: eventType, payload }),
    });
  } catch (e) {
    console.error('analytics log failed', e);
  }
}
