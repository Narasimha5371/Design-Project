import React, { useState, useEffect, useContext } from 'react';
import { View, Text, TouchableOpacity, FlatList } from 'react-native';
import db from '../database/db';
import { AuthContext } from '../contexts/AuthContext';
import { pullAndStore } from '../services/syncWorker';
import { useSyncState } from '../hooks/useSyncState';
import { logEvent } from '../services/analytics';

export default function HomeScreen({ navigation }) {
  const [chapters, setChapters] = useState([]);
  const { userId, role } = useContext(AuthContext);
  const syncStatus = useSyncState('en');

  const loadLocal = () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM LocalChapters;',
        [],
        (_, { rows }) => {
          setChapters(rows._array);
        }
      );
    });
  };

  useEffect(() => {
    loadLocal();
    logEvent('home_open');
  }, []);

  const sync = async () => {
    logEvent('sync_start');
    await pullAndStore('en');
    loadLocal();
    logEvent('sync_complete');
  };

  return (
    <View className="flex-1 p-4">
      <View className="flex-row justify-between items-center mb-4">
        <Text className="text-xl">Chapters</Text>
        <Text className="text-sm">Sync: {syncStatus}</Text>
        <View className="flex-row">
          <TouchableOpacity onPress={() => navigation.navigate('Profile')} className="mr-2">
            <Text className="text-blue-500">Profile</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
            <Text className="text-blue-500">Settings</Text>
          </TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity onPress={sync} className="bg-green-500 p-2 rounded mb-4">
        <Text className="text-white">Sync Chapters</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('History')} className="bg-gray-300 p-2 rounded mb-4">
        <Text>View History</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Content')} className="bg-blue-300 p-2 rounded mb-4">
        <Text>Generate Content</Text>
      </TouchableOpacity>
      {(role === 'teacher' || role === 'student') && (
        <TouchableOpacity onPress={() => navigation.navigate('Classrooms')} className="bg-indigo-300 p-2 rounded mb-4">
          <Text>Classes</Text>
        </TouchableOpacity>
      )}
      {role === 'teacher' && (
        <TouchableOpacity onPress={() => navigation.navigate('Teacher')} className="bg-purple-300 p-2 rounded mb-4">
          <Text>Teacher Portal</Text>
        </TouchableOpacity>
      )}
      {role === 'admin' && (
        <>
          <TouchableOpacity onPress={() => navigation.navigate('Admin')} className="bg-red-300 p-2 rounded mb-4">
            <Text>Admin Panel</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {/* open web dashboard */}} className="bg-yellow-300 p-2 rounded mb-4">
            <Text>Analytics Dashboard (web)</Text>
          </TouchableOpacity>
        </>
      )}
      <FlatList
        data={chapters}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => {
              logEvent('chapter_open', { chapterId: item.id });
              navigation.navigate('Lesson', { chapterId: item.id, userId, languageCode: item.language_code });
            }}
            className="p-3 border-b"
          >
            <Text>{item.title}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
