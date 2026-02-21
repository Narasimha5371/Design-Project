import React, { useState, useEffect } from 'react';
import { View, Text, FlatList } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function HistoryScreen() {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    (async () => {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        const res = await fetch('https://your-backend-url.com/api/v1/progress/history', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setHistory(data);
        }
      }
    })();
  }, []);

  return (
    <View className="flex-1 p-4">
      <Text className="text-xl mb-4">Study History</Text>
      <FlatList
        data={history}
        keyExtractor={item => String(item.chapter_id)}
        renderItem={({ item }) => (
          <View className="p-2 border-b">
            <Text>{item.title}</Text>
            <Text>Progress: {item.progress}</Text>
            <Text>Last: {item.last_updated}</Text>
          </View>
        )}
      />
    </View>
  );
}
