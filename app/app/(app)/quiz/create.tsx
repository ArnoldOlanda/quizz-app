import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCreateQuiz, useCreateQuestion } from '@/hooks/use-quiz';
import { createQuizSchema, type CreateQuizFormData, type CreateQuestionFormData } from '@/schemas/quiz';
import { Difficulty } from '@/types';
import { getErrorMessage } from '@/lib';
import { QuestionForm } from '@/components/question-form';
import { AiGenerateModal } from '@/components/ai-generate-modal';
import { AppButton } from '@/components/ui/app-button';
import { DifficultySelector } from '@/components/ui/difficulty-selector';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Surface } from '@/components/ui/surface';
import { TextField } from '@/components/ui/text-field';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Quiz authoring — create screen.
 *
 * The flow keeps its two steps and every rule it stated before: the quiz
 * step collects the name and the difficulty, the questions step collects the
 * questions and saves them. Only the presentation moves to the "Mesa de
 * ronda" tokens: a compact header, the shared fields, the quiet written
 * difficulty control, the added questions as rows on a surface and the
 * actions through the shared button.
 *
 * The accent stays out of this screen: it is not live-round state.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export default function CreateQuizScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'quiz' | 'questions'>('quiz');
  const [questions, setQuestions] = useState<CreateQuestionFormData[]>([]);
  const [quizId, setQuizId] = useState<string | null>(null);
  const [aiModalVisible, setAiModalVisible] = useState(false);

  const createQuizMutation = useCreateQuiz();
  const createQuestionMutation = useCreateQuestion();

  const {
    control: quizControl,
    handleSubmit: handleQuizSubmit,
    formState: { errors: quizErrors },
  } = useForm<CreateQuizFormData>({
    resolver: zodResolver(createQuizSchema),
    defaultValues: {
      name: '',
      difficulty: Difficulty.MEDIUM,
      categoryId: null,
    },
  });

  const onQuizSubmit = (data: CreateQuizFormData) => {
    createQuizMutation.mutate(data, {
      onSuccess: (quiz) => {
        setQuizId(quiz.id);
        setStep('questions');
      },
    });
  };

  const handleAddQuestion = (question: CreateQuestionFormData) => {
    setQuestions([...questions, question]);
  };

  const handleAddGeneratedQuestions = (newQuestions: CreateQuestionFormData[]) => {
    setQuestions([...questions, ...newQuestions]);
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleSaveQuiz = async () => {
    if (questions.length === 0) {
      Alert.alert('Error', 'Agregá al menos una pregunta');
      return;
    }

    try {
      await Promise.all(
        questions.map((q) =>
          createQuestionMutation.mutateAsync({
            ...q,
            quizId: quizId!,
          })
        )
      );
      router.back();
    } catch (error) {
      Alert.alert('Error', getErrorMessage(error));
    }
  };

  if (step === 'quiz') {
    return (
      <View style={styles.container}>
        <ScreenHeader
          testID="create-header"
          title="Crear Quiz"
          subtitle="Información básica"
        />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + spacing.xxl },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <Controller
            control={quizControl}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label="Nombre del quiz"
                placeholder="Ej: Capitales del mundo"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={quizErrors.name?.message}
              />
            )}
          />

          <Controller
            control={quizControl}
            name="difficulty"
            render={({ field: { onChange, value } }) => (
              <DifficultySelector value={value} onChange={onChange} showReadout />
            )}
          />

          {createQuizMutation.error ? (
            <View style={styles.errorBand} testID="create-api-error">
              <Text accessibilityRole="alert" style={styles.errorBandText}>
                {getErrorMessage(createQuizMutation.error)}
              </Text>
            </View>
          ) : null}

          <AppButton
            label="Continuar"
            fullWidth
            loading={createQuizMutation.isPending}
            onPress={handleQuizSubmit(onQuizSubmit)}
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        testID="create-header"
        title="Agregar Preguntas"
        subtitle={`${questions.length} pregunta(s) agregada(s)`}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {questions.length > 0 ? (
          <Surface style={styles.questionsSurface} testID="create-questions">
            {questions.map((q, index) => (
              <View
                key={index}
                style={[
                  styles.questionRow,
                  index < questions.length - 1
                    ? styles.questionRowDivider
                    : null,
                ]}
              >
                <Text style={styles.questionText}>
                  {index + 1}. {q.question}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Eliminar"
                  accessibilityHint={`Elimina la pregunta ${index + 1}`}
                  onPress={() => removeQuestion(index)}
                  style={styles.removeButton}
                >
                  <Text style={styles.removeLabel}>Eliminar</Text>
                </Pressable>
              </View>
            ))}
          </Surface>
        ) : null}

        <AppButton
          label="Generar con IA"
          icon="sparkles"
          variant="secondary"
          fullWidth
          onPress={() => setAiModalVisible(true)}
        />

        <QuestionForm onAdd={handleAddQuestion} />

        <AiGenerateModal
          visible={aiModalVisible}
          onClose={() => setAiModalVisible(false)}
          onAddQuestions={handleAddGeneratedQuestions}
        />

        {createQuestionMutation.error ? (
          <View style={styles.errorBand} testID="create-question-api-error">
            <Text accessibilityRole="alert" style={styles.errorBandText}>
              {getErrorMessage(createQuestionMutation.error)}
            </Text>
          </View>
        ) : null}

        <AppButton
          label="Guardar quiz"
          fullWidth
          disabled={questions.length === 0}
          loading={createQuestionMutation.isPending}
          onPress={handleSaveQuiz}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.xl,
  },
  errorBand: {
    backgroundColor: colors.dangerSurface,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  errorBandText: {
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
    textAlign: 'center',
  },
  questionsSurface: {
    padding: 0,
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  questionRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  questionText: {
    flex: 1,
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
  removeButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  removeLabel: {
    color: colors.danger,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
});
