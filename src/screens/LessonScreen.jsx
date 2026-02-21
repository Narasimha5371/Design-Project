import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Dimensions } from 'react-native';
import { useSyncState } from '../hooks/useSyncState';
import Markdown from 'react-native-markdown-display';
import { MathJax } from 'react-native-mathjax';
import { logEvent } from '../services/analytics';

// simple placeholder for video
function VideoPlayerMock() {
  return (
    <View className="flex-1 bg-black justify-center items-center">
      <Text className="text-white">[Video Player Mock]</Text>
    </View>
  );
}

// replace custom render tags
function sanitizeMarkdown(md) {
  return md.replace(/\[Render: svg_placeholder\]/g, '![placeholder](https://via.placeholder.com/150)');
}

export default function LessonScreen({ route }) {
  const { chapterId, userId, languageCode } = route.params;
  const [markdown, setMarkdown] = useState('');
  const syncStatus = useSyncState(languageCode);

  useEffect(() => {
    logEvent('lesson_view', { chapterId });
    // fetch local markdown from sqlite; placeholder here
    const sample = `# Title\n
Some explanation with math $E=mc^2$.\n
[Render: svg_placeholder]`;
    setMarkdown(sanitizeMarkdown(sample));
  }, [chapterId]);

  return (
    <View className="flex-1">
      <View className="p-2 bg-gray-100">
        <Text className="text-sm">Sync: {syncStatus}</Text>
      </View>
      <View style={{ height: Dimensions.get('window').height / 2 }}>
        <VideoPlayerMock />
      </View>
      <ScrollView className="flex-1 p-4">
        <MathJax
          mathJaxOptions={{
            // configuration if needed
          }}
        >
          <Markdown>{markdown}</Markdown>
        </MathJax>
      </ScrollView>
    </View>
  );
}
