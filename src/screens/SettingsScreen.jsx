import React, { useEffect } from 'react';
import { logEvent } from '../services/analytics';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SettingsScreen() {
  useEffect(() => {
    logEvent('settings_view');
    registerForPushNotificationsAsync();
  }, []);

  const registerForPushNotificationsAsync = async () => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      let finalStatus = status;
      if (status !== 'granted') {
        const { status: askStatus } = await Notifications.requestPermissionsAsync();
        finalStatus = askStatus;
      }
      if (finalStatus !== 'granted') {
        Alert.alert('Failed to get push token for push notification!');
        return;
      }
      const token = (await Notifications.getExpoPushTokenAsync()).data;
      await AsyncStorage.setItem('pushToken', token);
      // send to backend
      const auth = await AsyncStorage.getItem('token');
      await fetch('https://your-backend-url.com/api/v1/notifications/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: auth ? `Bearer ${auth}` : undefined,
        },
        body: JSON.stringify({ token }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <View className="flex-1 p-6">
      <Text className="text-2xl mb-4">Settings</Text>
      <Text>Push notifications are enabled by default when granted.</Text>
    </View>
  );
}
