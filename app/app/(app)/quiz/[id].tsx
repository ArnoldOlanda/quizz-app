import { useLocalSearchParams } from 'expo-router';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useQuiz } from '@/hooks/use-quiz';
import { Difficulty, AnswerOption, type Question } from '@/types';
import { Colors } from '@/constants/theme';

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  [Difficulty.EASY]: 'Fácil',
  [Difficulty.MEDIUM]: 'Media',
  [Difficulty.HARD]: 'Difícil',
};

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  [Difficulty.EASY]: Colors.success,
  [Difficulty.MEDIUM]: Colors.warning,
  [Difficulty.HARD]: Colors.danger,
};

const ANSWER_OPTIONS = [
  { key: AnswerOption.A, label: 'A' },
  { key: AnswerOption.B, label: 'B' },
  { key: AnswerOption.C, label: 'C' },
  { key: AnswerOption.D, label: 'D' },
];

export default function QuizDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: quiz, isLoading } = useQuiz(id!);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!quiz) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Quiz no encontrado</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.name}>{quiz.name}</Text>
        <View style={[styles.badge, { backgroundColor: DIFFICULTY_COLORS[quiz.difficulty] }]}>
          <Text style={styles.badgeText}>{DIFFICULTY_LABELS[quiz.difficulty]}</Text>
        </View>
        {quiz.category && (
          <Text style={styles.category}>{quiz.category.name}</Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Preguntas ({quiz.questions?.length ?? 0})
        </Text>

        {(!quiz.questions || quiz.questions.length === 0) ? (
          <Text style={styles.emptyText}>Este quiz no tiene preguntas</Text>
        ) : (
          quiz.questions.map((q, index) => (
            <QuestionCard key={q.id} question={q} index={index + 1} />
          ))
        )}
      </View>
    </ScrollView>
  );
}

function QuestionCard({ question, index }: { question: Question; index: number }) {
  const getOptionText = (option: AnswerOption) => {
    switch (option) {
      case AnswerOption.A: return question.optionA;
      case AnswerOption.B: return question.optionB;
      case AnswerOption.C: return question.optionC;
      case AnswerOption.D: return question.optionD;
    }
  };

  return (
    <View style={styles.questionCard}>
      <Text style={styles.questionText}>
        {index}. {question.question}
      </Text>
      
      <View style={styles.options}>
        {ANSWER_OPTIONS.map(({ key, label }) => (
          <View
            key={key}
            style={[
              styles.option,
              question.answer === key && styles.correctOption,
            ]}
          >
            <Text style={styles.optionLabel}>{label}</Text>
            <Text style={styles.optionText}>{getOptionText(key)}</Text>
            {question.answer === key && <Text style={styles.correctMark}>✓</Text>}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  error: {
    fontSize: 16,
    color: Colors.danger,
  },
  header: {
    backgroundColor: Colors.surface,
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  badgeText: {
    color: Colors.onPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  category: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 8,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: 40,
  },
  questionCard: {
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  questionText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 12,
  },
  options: {
    gap: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: Colors.surface,
    borderRadius: 8,
  },
  correctOption: {
    backgroundColor: Colors.successBackground,
  },
  optionLabel: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.surfaceMuted,
    textAlign: 'center',
    lineHeight: 24,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    marginRight: 12,
  },
  optionText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
  },
  correctMark: {
    fontSize: 18,
    color: Colors.success,
    fontWeight: 'bold',
  },
});
