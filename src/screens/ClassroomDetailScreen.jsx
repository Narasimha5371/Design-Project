import React, { useEffect, useState, useContext } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { getClassroom, assignToClass, enrollUser } from '../services/classroomService';
import { logEvent } from '../services/analytics';
import { AuthContext } from '../contexts/AuthContext';
import { queueTask } from '../services/contentWorker';

export default function ClassroomDetailScreen({ route, navigation }) {
  const { classId } = route.params;
  const [details, setDetails] = useState(null);
  const { role } = useContext(AuthContext);
  const [newMemberId, setNewMemberId] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('student');
  const [newAssignTitle, setNewAssignTitle] = useState('');
  const [newAssignChapter, setNewAssignChapter] = useState('');

  const load = async () => {
    try {
      const data = await getClassroom(classId);
      setDetails(data);
    } catch (err) {
      console.error('load class detail', err);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (!details) {
    return (
      <View className="flex-1 justify-center items-center">
        <Text>Loading...</Text>
      </View>
    );
  }

  const tryEnroll = async () => {
    if (!newMemberId) return;
    try {
      await enrollUser(classId, parseInt(newMemberId, 10), newMemberRole);
      setNewMemberId('');
      load();
    } catch (e) {
      console.error('enroll failed', e);
      queueTask('enroll', { class_id: classId, user_id: parseInt(newMemberId, 10), role: newMemberRole });
      setNewMemberId('');
    }
  };

  const tryAssign = async () => {
    if (!newAssignTitle || !newAssignChapter) return;
    try {
      await assignToClass(classId, newAssignTitle, parseInt(newAssignChapter, 10));
      setNewAssignTitle('');
      setNewAssignChapter('');
      load();
    } catch (e) {
      console.error('assign failed', e);
      queueTask('assign', { class_id: classId, title: newAssignTitle, chapter_id: parseInt(newAssignChapter, 10) });
      setNewAssignTitle('');
      setNewAssignChapter('');
    }
  };

  return (
    <View className="flex-1 p-4">
      <Text className="text-2xl mb-2">{details.name}</Text>
      <Text className="mb-4">{details.description}</Text>

      <Text className="text-xl">Assignments</Text>
      <FlatList
        data={details.assignments || []}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <TouchableOpacity
            className="p-2 border-b"
            onPress={() => {
              logEvent('assignment_open', { assignmentId: item.id });
              // navigate to lesson with chapterId
              navigation.navigate('Lesson', { chapterId: item.chapter_id });
            }}
          >
            <Text>{item.title}</Text>
          </TouchableOpacity>
        )}
      />

      {role === 'teacher' && (
        <View className="mt-4">
          <Text className="text-lg">New Assignment</Text>
          <TextInput
            placeholder="Title"
            value={newAssignTitle}
            onChangeText={setNewAssignTitle}
            className="border p-2 mb-2"
          />
          <TextInput
            placeholder="Chapter ID"
            value={newAssignChapter}
            onChangeText={setNewAssignChapter}
            keyboardType="numeric"
            className="border p-2 mb-2"
          />
          <TouchableOpacity onPress={tryAssign} className="bg-blue-400 p-2 rounded mb-4">
            <Text className="text-white">Assign</Text>
          </TouchableOpacity>
          <Text className="text-lg">Enroll Member</Text>
          <TextInput
            placeholder="User ID"
            value={newMemberId}
            onChangeText={setNewMemberId}
            keyboardType="numeric"
            className="border p-2 mb-2"
          />
          <TextInput
            placeholder="Role (student|teacher)"
            value={newMemberRole}
            onChangeText={setNewMemberRole}
            className="border p-2 mb-2"
          />
          <TouchableOpacity onPress={tryEnroll} className="bg-green-400 p-2 rounded">
            <Text className="text-white">Enroll</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text className="text-xl mt-4">Members</Text>
      <FlatList
        data={details.members || []}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <View className="p-2 border-b">
            <Text>{item.name} ({item.role})</Text>
          </View>
        )}
      />
    </View>
  );
}
