import 'nativewind/tailwind.css';
import React, { useEffect } from 'react';
import { SafeAreaView, StatusBar, Alert } from 'react-native';
import AppNavigator from './navigation/AppNavigator';
import { initDB } from './database/db';
import { AuthProvider } from './contexts/AuthContext';
import * as Notifications from 'expo-notifications';

export default function App() {
  useEffect(() => {
    initDB();
    // foreground notification handler
    const subscription = Notifications.addNotificationReceivedListener(notification => {
      Alert.alert('Notification', notification.request.content.body || '');
    });
    return () => subscription.remove();
  }, []);

  return (
    <AuthProvider>
      <SafeAreaView style={{ flex: 1 }}>
        <StatusBar />
        <AppNavigator />
      </SafeAreaView>
    </AuthProvider>
  );
}
