import React from 'react';
import { WebView } from 'react-native-webview';

// simple wrapper showing the web teacher portal
export default function TeacherScreen() {
  return (
    <WebView source={{ uri: 'https://your-backend-url.com/teacher' }} style={{ flex: 1 }} />
  );
}
