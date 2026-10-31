import { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useQuiz,
  useUpdateQuiz,
  useCreateQuestion,
  useUpdateQuestion,
  useDeleteQuestion,
} from '@/hooks/use-quiz';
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

/**
 * Quiz authoring — edit screen.
 *
 * The screen keeps its two steps and every rule it stated before: the quiz
 * step loads the quiz and updates it, the questions step edits the loaded
 * questions, adds new ones and removes the others. Only the presentation
 * moves to the "Mesa de ronda" tokens: a compact header, the shared fields,
 * the quiet written difficulty control, the questions as rows on a surface
 * and the actions through the shared button.
 *
 * The accent stays out of this screen: it is not live-round state.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

type EditableQuestion = CreateQuestionFormData & { id?: string };

export default function EditQuizScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: quiz, isLoading: quizLoading } = useQuiz(id!);

  const [step, setStep] = useState<'quiz' | 'questions'>('quiz');
  const [questions, setQuestions] = useState<EditableQuestion[]>([]);
  const [deletedQuestionIds, setDeletedQuestionIds] = useState<string[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [aiModalVisible, setAiModalVisible] = useState(false);

  const updateQuizMutation = useUpdateQuiz();
  const createQuestionMutation = useCreateQuestion();
  const updateQuestionMutation = useUpdateQuestion();
  const deleteQuestionMutation = useDeleteQuestion();

  const {
    control: quizControl,
    handleSubmit: handleQuizSubmit,
    formState: { errors: quizErrors },
    reset: resetQuizForm,
  } = useForm<CreateQuizFormData>({
    resolver: zodResolver(createQuizSchema),
    defaultValues: {
      name: '',
      difficulty: Difficulty.MEDIUM,
      categoryId: null,
    },
  });

  useEffect(() => {
    if (quiz) {
      resetQuizForm({
        name: quiz.name,
        difficulty: quiz.difficulty,
        categoryId: quiz.category?.id ?? null,
      });
      if (quiz.questions) {
        setQuestions(
          quiz.questions.map((q) => ({
            id: q.id,
            question: q.question,
            optionA: q.optionA,
            optionB: q.optionB,
            optionC: q.optionC,
            optionD: q.optionD,
            answer: q.answer,
          }))
        );
      }
    }
  }, [quiz, resetQuizForm]);

  const onQuizSubmit = (data: CreateQuizFormData) => {
    updateQuizMutation.mutate(
      { id: id!, data },
      { onSuccess: () => setStep('questions') }
    );
  };

  const handleAddQuestion = (question: CreateQuestionFormData) => {
    setQuestions([...questions, question]);
  };

  const handleAddGeneratedQuestions = (newQuestions: CreateQuestionFormData[]) => {
    setQuestions([...questions, ...newQuestions]);
  };

  const handleUpdateQuestion = (question: CreateQuestionFormData) => {
    if (editingIndex === null) return;
    const updated = [...questions];
    updated[editingIndex] = { ...updated[editingIndex], ...question };
    setQuestions(updated);
    setEditingIndex(null);
  };

  const handleEditQuestion = (index: number) => {
    setEditingIndex(index);
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
  };

  const removeQuestion = (index: number) => {
    const q = questions[index];
    if (q.id) {
      setDeletedQuestionIds([...deletedQuestionIds, q.id]);
    }
    setQuestions(questions.filter((_, i) => i !== index));
    if (editingIndex === index) {
      setEditingIndex(null);
    } else if (editingIndex !== null && editingIndex > index) {
      setEditingIndex(editingIndex - 1);
    }
  };

  const handleSaveQuiz = async () => {
    if (questions.length === 0) {
      Alert.alert('Error', 'El quiz debe tener al menos una pregunta');
      return;
    }

    setIsSaving(true);
    try {
      const toCreate = questions.filter((q) => !q.id);
      const toUpdate = questions.filter((q) => q.id);

      await Promise.all([
        ...toCreate.map((q) =>
          createQuestionMutation.mutateAsync({ ...q, quizId: id! })
        ),
        ...toUpdate.map((q) =>
          updateQuestionMutation.mutateAsync({
            id: q.id!,
            data: {
              question: q.question,
              optionA: q.optionA,
              optionB: q.optionB,
              optionC: q.optionC,
              optionD: q.optionD,
              answer: q.answer,
            },
          })
        ),
        ...deletedQuestionIds.map((qid) => deleteQuestionMutation.mutateAsync(qid)),
      ]);

      router.back();
    } catch (error) {
      Alert.alert('Error', getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  if (quizLoading) {
    return (
      <View style={styles.center} testID="edit-loading">
        <ActivityIndicator
          size="large"
          color={colors.textMuted}
          accessibilityLabel="Cargando"
        />
      </View>
    );
  }

  if (!quiz) {
    return (
      <View style={styles.center} testID="edit-not-found">
        <Text style={styles.notFound}>Quiz no encontrado</Text>
      </View>
    );
  }

  const editingQuestion = editingIndex !== null ? questions[editingIndex] : null;

  if (step === 'quiz') {
    return (
      <View style={styles.container}>
        <ScreenHeader
          testID="edit-header"
          title="Editar Quiz"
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

          {updateQuizMutation.error ? (
            <View style={styles.errorBand} testID="edit-api-error">
              <Text accessibilityRole="alert" style={styles.errorBandText}>
                {getErrorMessage(updateQuizMutation.error)}
              </Text>
            </View>
          ) : null}

          <AppButton
            label="Continuar"
            fullWidth
            loading={updateQuizMutation.isPending}
            onPress={handleQuizSubmit(onQuizSubmit)}
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        testID="edit-header"
        title="Editar Preguntas"
        subtitle={`${questions.length} pregunta(s) · ${deletedQuestionIds.length} eliminada(s)`}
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
          <Surface style={styles.questionsSurface} testID="edit-questions">
            {questions.map((q, index) => (
              <View
                key={q.id ?? `new-${index}`}
                style={[
                  styles.questionRow,
                  index < questions.length - 1
                    ? styles.questionRowDivider
                    : null,
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Editar pregunta ${index + 1}`}
                  onPress={() => handleEditQuestion(index)}
                  style={styles.questionContent}
                >
                  <Text style={styles.questionText}>
                    {index + 1}. {q.question}
                  </Text>

                  <Text style={styles.editHint}>Tocá para editar</Text>

                  {editingIndex === index ? (
                    <Text style={styles.editingSign}>Editando</Text>
                  ) : null}
                </Pressable>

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

        <QuestionForm
          key={editingIndex ?? 'new'}
          onAdd={handleAddQuestion}
          onUpdate={handleUpdateQuestion}
          initialData={editingQuestion}
        />

        <AiGenerateModal
          visible={aiModalVisible}
          onClose={() => setAiModalVisible(false)}
          onAddQuestions={handleAddGeneratedQuestions}
        />

        {editingIndex !== null ? (
          <AppButton
            label="Cancelar edición"
            variant="ghost"
            fullWidth
            onPress={handleCancelEdit}
          />
        ) : null}

        <AppButton
          label="Guardar cambios"
          fullWidth
          disabled={questions.length === 0}
          loading={isSaving}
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.canvas,
  },
  notFound: {
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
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
  questionContent: {
    flex: 1,
    gap: spacing.xs,
  },
  questionText: {
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
  editHint: {
    color: colors.textSubtle,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
  },
  editingSign: {
    color: colors.text,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.caption,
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
