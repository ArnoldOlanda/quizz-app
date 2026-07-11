import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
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
import { Colors } from '@/constants/theme';

const DIFFICULTY_OPTIONS = [
  { value: Difficulty.EASY, label: 'Fácil' },
  { value: Difficulty.MEDIUM, label: 'Media' },
  { value: Difficulty.HARD, label: 'Difícil' },
];

type EditableQuestion = CreateQuestionFormData & { id?: string };

export default function EditQuizScreen() {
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

  const editingQuestion = editingIndex !== null ? questions[editingIndex] : null;

  if (step === 'quiz') {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Editar Quiz</Text>
          <Text style={styles.subtitle}>Información básica</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nombre del quiz</Text>
            <Controller
              control={quizControl}
              name="name"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, quizErrors.name && styles.inputError]}
                  placeholder="Ej: Capitales del mundo"
                  placeholderTextColor={Colors.textMuted}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {quizErrors.name && (
              <Text style={styles.error}>{quizErrors.name.message}</Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Dificultad</Text>
            <Controller
              control={quizControl}
              name="difficulty"
              render={({ field: { onChange, value } }) => (
                <View style={styles.difficultyContainer}>
                  {DIFFICULTY_OPTIONS.map((option) => (
                    <Pressable
                      key={option.value}
                      style={[
                        styles.difficultyButton,
                        value === option.value && styles.difficultyButtonActive,
                      ]}
                      onPress={() => onChange(option.value)}
                    >
                      <Text
                        style={[
                          styles.difficultyButtonText,
                          value === option.value && styles.difficultyButtonTextActive,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            />
          </View>

          {updateQuizMutation.error && (
            <Text style={styles.apiError}>
              {getErrorMessage(updateQuizMutation.error)}
            </Text>
          )}

          <Pressable
            style={[styles.button, updateQuizMutation.isPending && styles.buttonDisabled]}
            onPress={handleQuizSubmit(onQuizSubmit)}
            disabled={updateQuizMutation.isPending}
          >
            {updateQuizMutation.isPending ? (
              <ActivityIndicator color={Colors.onPrimary} />
            ) : (
              <Text style={styles.buttonText}>Continuar</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Editar Preguntas</Text>
        <Text style={styles.subtitle}>
          {questions.length} pregunta(s) · {deletedQuestionIds.length} eliminada(s)
        </Text>
      </View>

      <View style={styles.form}>
        {questions.length > 0 && (
          <View style={styles.questionsList}>
            {questions.map((q, index) => (
              <View
                key={q.id ?? `new-${index}`}
                style={[
                  styles.questionPreview,
                  editingIndex === index && styles.questionPreviewEditing,
                ]}
              >
                <Pressable
                  style={styles.questionPreviewContent}
                  onPress={() => handleEditQuestion(index)}
                >
                  <Text style={styles.questionPreviewText}>
                    {index + 1}. {q.question}
                  </Text>
                  <Text style={styles.editHint}>Tocá para editar</Text>
                </Pressable>
                <Pressable onPress={() => removeQuestion(index)}>
                  <Text style={styles.removeButton}>Eliminar</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <Pressable
          style={styles.aiButton}
          onPress={() => setAiModalVisible(true)}
        >
          <Text style={styles.aiButtonText}>✨ Generar con IA</Text>
        </Pressable>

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

        {editingIndex !== null && (
          <Pressable style={styles.cancelEditButton} onPress={handleCancelEdit}>
            <Text style={styles.cancelEditText}>Cancelar edición</Text>
          </Pressable>
        )}

        <Pressable
          style={[styles.button, isSaving && styles.buttonDisabled]}
          onPress={handleSaveQuiz}
          disabled={isSaving || questions.length === 0}
        >
          {isSaving ? (
            <ActivityIndicator color={Colors.onPrimary} />
          ) : (
            <Text style={styles.buttonText}>Guardar cambios</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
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
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
  },
  form: {
    padding: 20,
    gap: 16,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    backgroundColor: Colors.surface,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  apiError: {
    fontSize: 14,
    color: Colors.danger,
    textAlign: 'center',
    padding: 12,
    backgroundColor: Colors.dangerBackground,
    borderRadius: 8,
  },
  difficultyContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  difficultyButtonActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  difficultyButtonText: {
    fontSize: 14,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  difficultyButtonTextActive: {
    color: Colors.onPrimary,
  },
  button: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: Colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  questionsList: {
    gap: 8,
    marginBottom: 16,
  },
  questionPreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: Colors.surface,
    borderRadius: 8,
  },
  questionPreviewEditing: {
    backgroundColor: Colors.warningBackground,
    borderWidth: 1,
    borderColor: Colors.warning,
  },
  questionPreviewContent: {
    flex: 1,
    marginRight: 8,
  },
  questionPreviewText: {
    fontSize: 14,
    color: Colors.text,
  },
  editHint: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  removeButton: {
    color: Colors.danger,
    fontSize: 13,
  },
  cancelEditButton: {
    padding: 12,
    alignItems: 'center',
  },
  cancelEditText: {
    color: Colors.textMuted,
    fontSize: 14,
  },
  aiButton: {
    backgroundColor: Colors.infoBackground,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
  },
  aiButtonText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});
