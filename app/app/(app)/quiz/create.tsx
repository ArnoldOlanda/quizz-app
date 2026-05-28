import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCreateQuiz, useCreateQuestion } from '@/hooks/use-quiz';
import { createQuizSchema, type CreateQuizFormData, type CreateQuestionFormData } from '@/schemas/quiz';
import { Difficulty } from '@/types';
import { getErrorMessage } from '@/lib';
import { QuestionForm } from '@/components/question-form';

const DIFFICULTY_OPTIONS = [
  { value: Difficulty.EASY, label: 'Fácil' },
  { value: Difficulty.MEDIUM, label: 'Media' },
  { value: Difficulty.HARD, label: 'Difícil' },
];

export default function CreateQuizScreen() {
  const [step, setStep] = useState<'quiz' | 'questions'>('quiz');
  const [questions, setQuestions] = useState<CreateQuestionFormData[]>([]);
  const [quizId, setQuizId] = useState<string | null>(null);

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
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Crear Quiz</Text>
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
                  placeholderTextColor="#999"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {quizErrors.name && <Text style={styles.error}>{quizErrors.name.message}</Text>}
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

          {createQuizMutation.error && (
            <Text style={styles.apiError}>
              {getErrorMessage(createQuizMutation.error)}
            </Text>
          )}

          <Pressable
            style={[styles.button, createQuizMutation.isPending && styles.buttonDisabled]}
            onPress={handleQuizSubmit(onQuizSubmit)}
            disabled={createQuizMutation.isPending}
          >
            {createQuizMutation.isPending ? (
              <ActivityIndicator color="#fff" />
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
        <Text style={styles.title}>Agregar Preguntas</Text>
        <Text style={styles.subtitle}>{questions.length} pregunta(s) agregada(s)</Text>
      </View>

      <View style={styles.form}>
        {questions.length > 0 && (
          <View style={styles.questionsList}>
            {questions.map((q, index) => (
              <View key={index} style={styles.questionPreview}>
                <Text style={styles.questionPreviewText}>{index + 1}. {q.question}</Text>
                <Pressable onPress={() => removeQuestion(index)}>
                  <Text style={styles.removeButton}>Eliminar</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <QuestionForm onAdd={handleAddQuestion} />

        {createQuestionMutation.error && (
          <Text style={styles.apiError}>
            {getErrorMessage(createQuestionMutation.error)}
          </Text>
        )}

        <Pressable
          style={[styles.button, createQuestionMutation.isPending && styles.buttonDisabled]}
          onPress={handleSaveQuiz}
          disabled={createQuestionMutation.isPending || questions.length === 0}
        >
          {createQuestionMutation.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Guardar quiz</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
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
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  inputError: {
    borderColor: '#ef4444',
  },
  error: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 4,
  },
  apiError: {
    fontSize: 14,
    color: '#ef4444',
    textAlign: 'center',
    padding: 12,
    backgroundColor: '#fee',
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
    borderColor: '#ddd',
    alignItems: 'center',
  },
  difficultyButtonActive: {
    backgroundColor: '#0a7ea4',
    borderColor: '#0a7ea4',
  },
  difficultyButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  difficultyButtonTextActive: {
    color: '#fff',
  },
  button: {
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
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
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  questionPreviewText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    marginRight: 8,
  },
  removeButton: {
    color: '#ef4444',
    fontSize: 13,
  },
});
