import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { generateContent } from '../services/contentWorker';

export default function ContentScreen() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);

  const generate = async () => {
    const data = await generateContent(input);
    setResult(data);
  };

  return (
    <View className="flex-1 p-4">
      <Text className="text-xl mb-2">Generate Content</Text>
      <TextInput
        className="border p-2 mb-2 h-24"
        multiline
        value={input}
        onChangeText={setInput}
        placeholder="Enter topic or transcript..."
      />
      <TouchableOpacity onPress={generate} className="bg-blue-500 p-2 rounded mb-4">
        <Text className="text-white text-center">Generate</Text>
      </TouchableOpacity>
      {result && result.queued && (
        <Text className="text-red-500">Offline – your request has been queued and will run when online.</Text>
      )}
      {result && !result.queued && (
        <ScrollView>
          <Text className="font-bold">Markdown:</Text>
          <Text>{result.markdown_text}</Text>
          <Text className="font-bold mt-2">Flashcards:</Text>
          {result.flashcards.map((f,i)=><Text key={i}>{f.question} - {f.answer}</Text>)}
        </ScrollView>
      )}
    </View>
  );
}
