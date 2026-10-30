import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useQuiz } from '@/hooks/use-quiz';
import { AnswerOption as AnswerOptionValue, type Question } from '@/types';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';
import { AnswerOption } from '@/components/ui/answer-option';
import { DifficultyTag } from '@/components/ui/difficulty-tag';
import { EmptyState } from '@/components/ui/empty-state';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Surface } from '@/components/ui/surface';

const ANSWER_OPTIONS = [
  { key: AnswerOptionValue.A, label: 'A' },
  { key: AnswerOptionValue.B, label: 'B' },
  { key: AnswerOptionValue.C, label: 'C' },
  { key: AnswerOptionValue.D, label: 'D' },
];

/**
 * Quiz detail of the "Mesa de ronda" direction.
 *
 * The screen is a read-only view of the answer key: the quiz name leads,
 * the difficulty is a quiet status, and every question shows its four
 * options with the correct one named in writing. No card grid, no colored
 * squares, no shadow and no symbol carrying the meaning on its own.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

function optionText(question: Question, option: AnswerOptionValue): string {
  switch (option) {
    case AnswerOptionValue.A:
      return question.optionA;
    case AnswerOptionValue.B:
      return question.optionB;
    case AnswerOptionValue.C:
      return question.optionC;
    case AnswerOptionValue.D:
      return question.optionD;
  }
}

export default function QuizDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: quiz, isLoading } = useQuiz(id!);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.textMuted} />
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

  const questions = quiz.questions ?? [];

  return (
    <View style={styles.container}>
      <ScreenHeader testID="quiz-detail-header" title={quiz.name} />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentInner}
      >
        <View style={styles.meta}>
          <DifficultyTag difficulty={quiz.difficulty} />

          {quiz.category ? (
            <Text style={styles.category}>{quiz.category.name}</Text>
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>Preguntas ({questions.length})</Text>

        {questions.length === 0 ? (
          <EmptyState
            title="Este quiz no tiene preguntas"
            style={styles.empty}
          />
        ) : (
          questions.map((question, index) => (
            <View key={question.id} style={styles.questionBlock}>
              <Surface tone="raised" style={styles.question}>
                <Text style={styles.questionText}>
                  {index + 1}. {question.question}
                </Text>
              </Surface>

              <View style={styles.options}>
                {ANSWER_OPTIONS.map(({ key, label }) => (
                  <AnswerOption
                    key={key}
                    letter={label}
                    text={optionText(question, key)}
                    state={question.answer === key ? 'correct' : 'idle'}
                    readOnly
                  />
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.canvas,
  },
  error: {
    color: colors.danger,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.body,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  category: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.title,
    marginTop: spacing.sm,
  },
  empty: {
    marginTop: spacing.xl,
  },
  questionBlock: {
    gap: spacing.sm,
  },
  question: {
    padding: spacing.md,
  },
  questionText: {
    color: colors.text,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.body,
  },
  options: {
    gap: spacing.sm,
  },
});
