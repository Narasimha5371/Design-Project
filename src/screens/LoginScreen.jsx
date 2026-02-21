import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { AuthContext } from '../contexts/AuthContext';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(AuthContext);

  const onLogin = async () => {
    const ok = await login(email, password);
    if (ok) {
      navigation.replace('Home');
    } else {
      Alert.alert('Error', 'Login failed');
    }
  };

  return (
    <View className="flex-1 justify-center p-6">
      <Text className="text-2xl mb-4">Sign In</Text>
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
      <TouchableOpacity onPress={onLogin} className="bg-blue-500 p-3 rounded">
        <Text className="text-center text-white">Login</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Register')} className="mt-4">
        <Text className="text-center text-blue-500">Don't have an account? Register</Text>
      </TouchableOpacity>
    </View>
  );
}
