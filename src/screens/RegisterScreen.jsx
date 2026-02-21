import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const onRegister = async () => {
    try {
      const res = await fetch('https://your-backend-url.com/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      if (!res.ok) throw new Error('Register failed');
      const data = await res.json();
      Alert.alert('Success', 'Account created! Please log in.');
      navigation.replace('Login');
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Unable to register');
    }
  };

  return (
    <View className="flex-1 justify-center p-6">
      <Text className="text-2xl mb-4">Register</Text>
      <TextInput
        placeholder="Name"
        value={name}
        onChangeText={setName}
        className="border p-2 mb-4"
      />
      <TextInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        className="border p-2 mb-4"
        autoCapitalize="none"
      />
      <TextInput
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        className="border p-2 mb-4"
        secureTextEntry
      />
      <TouchableOpacity onPress={onRegister} className="bg-blue-500 p-3 rounded">
        <Text className="text-center text-white">Create Account</Text>
      </TouchableOpacity>
    </View>
  );
}
