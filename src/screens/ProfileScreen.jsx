import React, { useContext, useState, useEffect } from 'react';
import { logEvent } from '../services/analytics';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../contexts/AuthContext';

export default function ProfileScreen() {
  const { userId, token, logout } = useContext(AuthContext);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    logEvent('profile_view');
    // fetch user profile from backend
    (async () => {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        const res = await fetch('https://your-backend-url.com/api/v1/profile/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setName(data.name);
          setEmail(data.email);
        }
      }
    })();
  }, []);

  const onLogout = () => {
    logout();
  };

  const onSave = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const payload = {};
      if (name) payload.name = name;
      if (email) payload.email = email;
      if (password) payload.password = password;
      const res = await fetch('https://your-backend-url.com/api/v1/profile/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        Alert.alert('Saved');
      } else {
        Alert.alert('Error', 'Could not save');
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <View className="flex-1 p-6">
      <Text className="text-2xl mb-4">Profile</Text>
      <Text>Name:</Text>
      <TextInput value={name} onChangeText={setName} className="border p-2 mb-2" />
      <Text>Email:</Text>
      <TextInput value={email} onChangeText={setEmail} className="border p-2 mb-2" autoCapitalize="none" />
      <Text>Password:</Text>
      <TextInput value={password} onChangeText={setPassword} className="border p-2 mb-2" secureTextEntry />
      <TouchableOpacity onPress={onSave} className="mt-2 bg-blue-500 p-2 rounded">
        <Text className="text-white text-center">Save Profile</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onLogout} className="mt-6 bg-red-500 p-2 rounded">
        <Text className="text-white text-center">Log Out</Text>
      </TouchableOpacity>
    </View>
  );
}
