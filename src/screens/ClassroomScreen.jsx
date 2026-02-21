import React, { useState, useEffect, useContext } from 'react';
import { View, Text, TouchableOpacity, FlatList, TextInput } from 'react-native';
import { listClassrooms, createClassroom } from '../services/classroomService';
import { AuthContext } from '../contexts/AuthContext';
import { logEvent } from '../services/analytics';
import { queueTask } from '../services/contentWorker';

export default function ClassroomScreen({ navigation }) {
  const [classes, setClasses] = useState([]);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const { role } = useContext(AuthContext);

  const load = async () => {
    try {
      const data = await listClassrooms();
      setClasses(data);
    } catch (err) {
      console.error('load classes', err);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submitNewClass = async () => {
    if (!newName) return;
    try {
      await createClassroom(newName, newDesc);
      setNewName('');
      setNewDesc('');
      load();
    } catch (e) {
      console.error('could not create class online', e);
      queueTask('create_classroom', { name: newName, description: newDesc });
      setNewName('');
      setNewDesc('');
    }
  };

  return (
    <View className="flex-1 p-4">
      <Text className="text-xl mb-4">My Classes</Text>
    {role === 'teacher' && (
      <View className="mb-4">
        <Text className="text-lg">New Classroom</Text>
        <TextInput
          placeholder="Name"
          value={newName}
          onChangeText={setNewName}
          className="border p-2 mb-2"
        />
        <TextInput
          placeholder="Description"
          value={newDesc}
          onChangeText={setNewDesc}
          className="border p-2 mb-2"
        />
        <TouchableOpacity onPress={submitNewClass} className="bg-green-400 p-2 rounded">
          <Text className="text-white">Create</Text>
        </TouchableOpacity>
      </View>
    )}
      <FlatList
        data={classes}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => {
              logEvent('class_open', { classId: item.id });
              navigation.navigate('ClassroomDetail', { classId: item.id });
            }}
            className="p-3 border-b"
          >
            <Text className="text-lg">{item.name}</Text>
            {item.description ? <Text className="text-sm text-gray-600">{item.description}</Text> : null}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
