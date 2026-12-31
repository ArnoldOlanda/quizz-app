import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useCreateQuestion,
  useDeleteQuestion,
  useQuiz,
  useUpdateQuestion,
} from '@/hooks/use-quiz';
import { getErrorMessage } from '@/lib';
import { toast } from '@/stores/toast.store';
import type { CreateQuestionFormData } from '@/schemas/quiz';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';

import { AiGenerateModal } from './ai-generate-modal';
import { QuestionFormSheet } from './question-form-sheet';
import { AppButton } from './ui/app-button';
import { ScreenHeader } from './ui/screen-header';
import { StatusNote } from './ui/status-note';
import { Surface } from './ui/surface';

/**
 * The questions step of the quiz authoring flow.
 *
 * One screen serves both directions: the create route and the edit route
 * only supply the quiz id and the mode. The screen keeps the questions in
 * its own state — a question is the written form plus an optional id that
 * marks it as already persisted — and the removed questions are remembered
 * by their ids, so the save creates the new ones, updates the edited ones
 * and deletes the removed ones.
 *
 * The manual question form is not part of the screen body: it lives in the
 * question sheet, a sibling of the AI generation sheet, and the two are
 * never open at the same time.
 *
 * The screen keeps the rules the flow stated before: the "Eliminar" action,
 * the "Toca para editar" hint, the "Editando" sign, the save labels, the
 * guards and the written API failure. The accent stays out of the screen:
 * it is not live-round state.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export type QuizAuthoringMode = 'create' | 'edit';

export interface QuizAuthoringScreenProps {
  /** The quiz whose questions are being authored. */
  quizId: string;
  /** Whether the quiz was just created or already existed. */
  mode: QuizAuthoringMode;
}

/**
 * A question of the authoring screen: the written form plus the id of the
 * persisted question, when it has one.
 */
type AuthoringQuestion = CreateQuestionFormData & { id?: string };

const CREATE_GUARD = 'Agregá al menos una pregunta';
const EDIT_GUARD = 'El quiz debe tener al menos una pregunta';

export function QuizAuthoringScreen({
  quizId,
  mode,
}: QuizAuthoringScreenProps) {
  const insets = useSafeAreaInsets();
  const { data: quiz, isLoading } = useQuiz(quizId);

  const [questions, setQuestions] = useState<AuthoringQuestion[]>([]);
  const [deletedQuestionIds, setDeletedQuestionIds] = useState<string[]>([]);
  const [editingQuestion, setEditingQuestion] =
    useState<AuthoringQuestion | null>(null);
  const [questionSheetVisible, setQuestionSheetVisible] = useState(false);
  const [aiSheetVisible, setAiSheetVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const createQuestionMutation = useCreateQuestion();
  const updateQuestionMutation = useUpdateQuestion();
  const deleteQuestionMutation = useDeleteQuestion();

  const isEdit = mode === 'edit';

  // The persisted questions arrive with the quiz: the edit flow starts from
  // them. The create flow starts from an empty list, because the quiz it
  // receives was just created and every question it holds is new.
  const seededQuizIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!quiz || !isEdit) {
      return;
    }

    if (seededQuizIdRef.current === quizId) {
      return;
    }

    seededQuizIdRef.current = quizId;

    setQuestions(
      (quiz.questions ?? []).map((question) => ({
        id: question.id,
        question: question.question,
        optionA: question.optionA,
        optionB: question.optionB,
        optionC: question.optionC,
        optionD: question.optionD,
        answer: question.answer,
      }))
    );
  }, [quiz, isEdit, quizId]);

  const openAddQuestion = () => {
    setAiSheetVisible(false);
    setEditingQuestion(null);
    setQuestionSheetVisible(true);
  };

  const openEditQuestion = (question: AuthoringQuestion) => {
    setAiSheetVisible(false);
    setEditingQuestion(question);
    setQuestionSheetVisible(true);
  };

  const openAiSheet = () => {
    setQuestionSheetVisible(false);
    setEditingQuestion(null);
    setAiSheetVisible(true);
  };

  const handleQuestionSubmit = (question: CreateQuestionFormData) => {
    if (editingQuestion) {
      // The edited question replaces its row in place and keeps its id.
      setQuestions((list) =>
        list.map((current) =>
          current === editingQuestion ? { ...current, ...question } : current
        )
      );
      setEditingQuestion(null);
      return;
    }

    setQuestions((list) => [...list, question]);
  };

  const handleQuestionClose = () => {
    // The edit is transient: dismissing the sheet abandons it and leaves
    // the row untouched.
    setQuestionSheetVisible(false);
    setEditingQuestion(null);
  };

  const handleAddGeneratedQuestions = (newQuestions: CreateQuestionFormData[]) => {
    setQuestions((list) => [...list, ...newQuestions]);
  };

  const removeQuestion = (question: AuthoringQuestion) => {
    if (question.id) {
      setDeletedQuestionIds((ids) => [...ids, question.id as string]);
    }

    setQuestions((list) => list.filter((current) => current !== question));

    if (editingQuestion === question) {
      setEditingQuestion(null);
    }
  };

  const handleSave = async () => {
    if (questions.length === 0) {
      toast.error('Error', isEdit ? EDIT_GUARD : CREATE_GUARD);
      return;
    }

    setIsSaving(true);

    try {
      const toCreate = questions.filter((question) => !question.id);
      const toUpdate = questions.filter((question) => question.id);

      await Promise.all([
        ...toCreate.map((question) =>
          createQuestionMutation.mutateAsync({ ...question, quizId })
        ),
        ...toUpdate.map((question) =>
          updateQuestionMutation.mutateAsync({
            id: question.id as string,
            data: {
              question: question.question,
              optionA: question.optionA,
              optionB: question.optionB,
              optionC: question.optionC,
              optionD: question.optionD,
              answer: question.answer,
            },
          })
        ),
        ...deletedQuestionIds.map((id) =>
          deleteQuestionMutation.mutateAsync(id)
        ),
      ]);

      router.back();
    } catch (error) {
      toast.error('Error', getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.center} testID="quiz-authoring-loading">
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
      <View style={styles.center} testID="quiz-authoring-not-found">
        <Text style={styles.notFound}>Quiz no encontrado</Text>
      </View>
    );
  }

  const mutationError =
    createQuestionMutation.error ??
    updateQuestionMutation.error ??
    deleteQuestionMutation.error;

  return (
    <View style={styles.container}>
      <ScreenHeader
        testID="quiz-authoring-header"
        title={isEdit ? 'Editar Preguntas' : 'Agregar Preguntas'}
        subtitle={
          isEdit
            ? `${questions.length} pregunta(s) · ${deletedQuestionIds.length} eliminada(s)`
            : `${questions.length} pregunta(s) agregada(s)`
        }
      />

      <ScrollView
        testID="quiz-authoring-scroll"
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {questions.length > 0 ? (
          <Surface style={styles.questionsSurface} testID="quiz-authoring-questions">
            {questions.map((question, index) => (
              <View
                key={question.id ?? `new-${index}`}
                testID={`quiz-authoring-question-${index + 1}`}
                style={[
                  styles.questionRow,
                  index < questions.length - 1
                    ? styles.questionRowDivider
                    : null,
                ]}
              >
                {isEdit ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Editar pregunta ${index + 1}`}
                    onPress={() => openEditQuestion(question)}
                    style={styles.questionContent}
                  >
                    <Text style={styles.questionText}>
                      {index + 1}. {question.question}
                    </Text>

                    <Text style={styles.editHint}>Toca para editar</Text>

                    {editingQuestion === question ? (
                      <Text style={styles.editingSign}>Editando</Text>
                    ) : null}
                  </Pressable>
                ) : (
                  <View style={styles.questionContent}>
                    <Text style={styles.questionText}>
                      {index + 1}. {question.question}
                    </Text>
                  </View>
                )}

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Eliminar"
                  accessibilityHint={`Elimina la pregunta ${index + 1}`}
                  onPress={() => removeQuestion(question)}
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
          fullWidth
          onPress={openAiSheet}
        />

        <AppButton
          label="Agregar pregunta"
          icon="add"
          variant="ghost"
          fullWidth
          onPress={openAddQuestion}
        />

        <AiGenerateModal
          visible={aiSheetVisible}
          quizName={quiz.name}
          difficulty={quiz.difficulty}
          onClose={() => setAiSheetVisible(false)}
          onAddQuestions={handleAddGeneratedQuestions}
        />

        <QuestionFormSheet
          visible={questionSheetVisible}
          initialData={editingQuestion}
          onSubmit={handleQuestionSubmit}
          onClose={handleQuestionClose}
        />

        {mutationError ? (
          <StatusNote
            testID="quiz-authoring-api-error"
            message={getErrorMessage(mutationError)}
          />
        ) : null}

        <AppButton
          label={isEdit ? 'Guardar cambios' : 'Guardar quiz'}
          fullWidth
          disabled={questions.length === 0}
          loading={isSaving}
          onPress={handleSave}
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
    minHeight: 44,
    justifyContent: 'center',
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
