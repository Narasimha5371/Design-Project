import React, { useState, useEffect } from 'react';
import { View, Text, FlatList } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function AdminScreen() {
  const [users, setUsers] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [assignments, setAssignments] = useState([]);

  useEffect(() => {
    (async () => {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        const ures = await fetch('https://your-backend-url.com/api/v1/admin/users', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (ures.ok) {
          setUsers(await ures.json());
        }
        const cres = await fetch('https://your-backend-url.com/api/v1/admin/chapters', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cres.ok) {
          setChapters(await cres.json());
        }
        const clsres = await fetch('https://your-backend-url.com/api/v1/admin/classrooms', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (clsres.ok) {
          setClassrooms(await clsres.json());
        }
        const ares = await fetch('https://your-backend-url.com/api/v1/admin/assignments', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (ares.ok) {
          setAssignments(await ares.json());
        }
      }
    })();
  }, []);

  return (
    <View className="flex-1 p-4">
      <Text className="text-xl mb-2">Admin</Text>
      <Text className="font-bold">Users</Text>
      <FlatList
        data={users}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <Text>{item.id}: {item.email} ({item.name})</Text>
        )}
      />
      <Text className="font-bold mt-4">Chapters</Text>
      <FlatList
        data={chapters}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <Text>{item.id}: {item.default_title}</Text>
        )}
      />
      <Text className="font-bold mt-4">Classrooms</Text>
      <FlatList
        data={classrooms}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <Text>{item.id}: {item.name}</Text>
        )}
      />
      <Text className="font-bold mt-4">Assignments</Text>
      <FlatList
        data={assignments}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <Text>{item.id}: {item.title}</Text>
        )}
      />
    </View>
  );
}
