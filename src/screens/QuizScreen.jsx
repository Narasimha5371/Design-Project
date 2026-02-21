import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import db from '../database/db';
import { useSyncState } from '../hooks/useSyncState';
import { logEvent } from '../services/analytics';

export default function QuizScreen({ route }) {
  const { chapterId, userId, languageCode } = route.params;
  const [questions, setQuestions] = useState([]);
  const syncStatus = useSyncState(languageCode);
  const [answers, setAnswers] = useState({});
  const [graded, setGraded] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    logEvent('quiz_view', { chapterId });
    // fetch JSON blob from local DB; for demo we'll hardcode
    const sample = [
      {
        question: 'What is 2+2?',
        choices: ['1', '2', '3', '4'],
        correct_choice: '4',
        rationale: 'Because 2+2 equals 4.',
      },
      // 4 more questions...
    ];
    setQuestions(sample);
  }, [chapterId]);

  const selectChoice = (idx, choice) => {
    logEvent('quiz_choice', { chapterId, question: idx, choice });
    setAnswers(prev => ({ ...prev, [idx]: choice }));
  };

  const grade = () => {
    logEvent('quiz_submit', { chapterId, answers });
    let correct = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.correct_choice) correct++;
    });
    setScore(correct);
    setGraded(true);

    // mark progress dirty
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE LocalProgress SET is_synced = 0, last_updated = datetime('now') WHERE user_id=? AND chapter_id=?;`,
        [userId, chapterId]
      );
    });
  };

  if (graded) {
    return (
      <View className="flex-1">
        <View className="p-2 bg-gray-100">
          <Text className="text-sm">Sync: {syncStatus}</Text>
        </View>
        <View className="flex-1 justify-center items-center">
          <Text className="text-xl">Your score: {score} / {questions.length}</Text>
          {questions.map((q, i) => (
            <View key={i} className="p-2">
              <Text>{q.question}</Text>
              <Text>Correct: {q.correct_choice}</Text>
              <Text>Rationale: {q.rationale}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <View className="p-2 bg-gray-100">
        <Text className="text-sm">Sync: {syncStatus}</Text>
      </View>
      <ScrollView className="flex-1 p-4">
      {questions.map((q, i) => (
        <View key={i} className="mb-4">
          <Text className="font-bold">{i + 1}. {q.question}</Text>
          {q.choices.map(c => (
            <TouchableOpacity
              key={c}
              onPress={() => selectChoice(i, c)}
              className={`p-2 mt-1 border rounded ${answers[i] === c ? 'bg-blue-200' : 'bg-white'}`}
            >
              <Text>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}
      <TouchableOpacity onPress={grade} className="bg-green-500 p-3 rounded mt-2">
        <Text className="text-center text-white">Submit</Text>
      </TouchableOpacity>
    </ScrollView>
    </View>
  );
}
