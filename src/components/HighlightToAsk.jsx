import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, TextInput } from 'react-native';
import { useSyncState } from '../hooks/useSyncState';

export default function HighlightToAsk({ children }) {
  const [selection, setSelection] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);

  const onExplain = async () => {
    try {
      const res = await fetch('https://your-backend-url.com/api/v1/tutor/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ highlighted_text: selection, query: question }),
      });
      const data = await res.json();
      setAnswer(data.answer);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {/* in a real implementation you'd capture selection events; here's a simplified placeholder */}
      <View>{children}</View>
      {selection ? (
        <TouchableOpacity
          style={{ position: 'absolute', bottom: 80, right: 20, backgroundColor: '#007AFF', padding: 10, borderRadius: 8 }}
          onPress={() => setModalVisible(true)}
        >
          <Text style={{ color: '#fff' }}>Explain</Text>
        </TouchableOpacity>
      ) : null}

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 8, padding: 20 }}>
            <Text>Question about:</Text>
            <Text style={{ fontStyle: 'italic' }}>{selection}</Text>
            <TextInput
              placeholder="Your query"
              value={question}
              onChangeText={setQuestion}
              style={{ borderBottomWidth: 1, marginVertical: 10 }}
            />
            <TouchableOpacity onPress={onExplain} style={{ marginVertical: 10 }}>
              <Text style={{ color: '#007AFF' }}>Get Answer</Text>
            </TouchableOpacity>
            {answer && <Text>{answer}</Text>}
            <TouchableOpacity onPress={() => setModalVisible(false)} style={{ marginTop: 10 }}>
              <Text style={{ color: 'red' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
