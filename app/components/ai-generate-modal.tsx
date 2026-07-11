import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useGenerateQuestions } from '@/hooks/use-ai';
import { Difficulty } from '@/types';
import type { CreateQuestionFormData } from '@/schemas/quiz';
import { Colors } from '@/constants/theme';

interface AiGenerateModalProps {
  visible: boolean;
  onClose: () => void;
  onAddQuestions: (questions: CreateQuestionFormData[]) => void;
}

const DIFFICULTY_OPTIONS = [
  { value: Difficulty.EASY, label: 'Fácil' },
  { value: Difficulty.MEDIUM, label: 'Media' },
  { value: Difficulty.HARD, label: 'Difícil' },
];

export function AiGenerateModal({ visible, onClose, onAddQuestions }: AiGenerateModalProps) {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.MEDIUM);
  const [generatedQuestions, setGeneratedQuestions] = useState<CreateQuestionFormData[] | null>(null);

  const generateMutation = useGenerateQuestions();

  const handleGenerate = () => {
    if (!topic.trim()) {
      Alert.alert('Error', 'Ingresá un tema para generar preguntas');
      return;
    }

    setGeneratedQuestions(null);
    generateMutation.mutate(
      { topic: topic.trim(), count, difficulty },
      {
        onSuccess: (questions) => {
          setGeneratedQuestions(questions);
        },
      },
    );
  };

  const handleAddAll = () => {
    if (generatedQuestions && generatedQuestions.length > 0) {
      onAddQuestions(generatedQuestions);
      handleClose();
    }
  };

  const handleClose = () => {
    setTopic('');
    setCount(5);
    setDifficulty(Difficulty.MEDIUM);
    setGeneratedQuestions(null);
    generateMutation.reset();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Generar con IA</Text>
            <Pressable onPress={handleClose}>
              <Text style={styles.closeButton}>Cerrar</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Tema</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: Capitales del mundo, Física cuántica..."
                placeholderTextColor={Colors.textMuted}
                value={topic}
                onChangeText={setTopic}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Cantidad de preguntas</Text>
              <View style={styles.countContainer}>
                <Pressable
                  style={[styles.countButton, count <= 1 && styles.countButtonDisabled]}
                  onPress={() => setCount(Math.max(1, count - 1))}
                  disabled={count <= 1}
                >
                  <Text style={[styles.countButtonText, count <= 1 && styles.countButtonTextDisabled]}>-</Text>
                </Pressable>
                <Text style={styles.countValue}>{count}</Text>
                <Pressable
                  style={[styles.countButton, count >= 20 && styles.countButtonDisabled]}
                  onPress={() => setCount(Math.min(20, count + 1))}
                  disabled={count >= 20}
                >
                  <Text style={[styles.countButtonText, count >= 20 && styles.countButtonTextDisabled]}>+</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Dificultad</Text>
              <View style={styles.difficultyContainer}>
                {DIFFICULTY_OPTIONS.map((option) => (
                  <Pressable
                    key={option.value}
                    style={[
                      styles.difficultyButton,
                      difficulty === option.value && styles.difficultyButtonActive,
                    ]}
                    onPress={() => setDifficulty(option.value)}
                  >
                    <Text
                      style={[
                        styles.difficultyButtonText,
                        difficulty === option.value && styles.difficultyButtonTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Pressable
              style={[styles.generateButton, generateMutation.isPending && styles.buttonDisabled]}
              onPress={handleGenerate}
              disabled={generateMutation.isPending}
            >
              {generateMutation.isPending ? (
                <ActivityIndicator color={Colors.onPrimary} />
              ) : (
                <Text style={styles.generateButtonText}>✨ Generar</Text>
              )}
            </Pressable>

            {generateMutation.error && (
              <Text style={styles.apiError}>
                {generateMutation.error instanceof Error
                  ? generateMutation.error.message
                  : 'Error al generar preguntas'}
              </Text>
            )}

            {generatedQuestions && generatedQuestions.length > 0 && (
              <View style={styles.resultSection}>
                <Text style={styles.resultTitle}>
                  {generatedQuestions.length} pregunta(s) generada(s)
                </Text>

                {generatedQuestions.map((q, index) => (
                  <View key={index} style={styles.questionCard}>
                    <Text style={styles.questionNumber}>#{index + 1}</Text>
                    <Text style={styles.questionText}>{q.question}</Text>
                    <View style={styles.optionsList}>
                      <Text style={[styles.optionText, q.answer === 'A' && styles.correctOption]}>
                        A) {q.optionA}
                      </Text>
                      <Text style={[styles.optionText, q.answer === 'B' && styles.correctOption]}>
                        B) {q.optionB}
                      </Text>
                      <Text style={[styles.optionText, q.answer === 'C' && styles.correctOption]}>
                        C) {q.optionC}
                      </Text>
                      <Text style={[styles.optionText, q.answer === 'D' && styles.correctOption]}>
                        D) {q.optionD}
                      </Text>
                    </View>
                  </View>
                ))}

                <Pressable style={styles.addButton} onPress={handleAddAll}>
                  <Text style={styles.addButtonText}>
                    Agregar {generatedQuestions.length} pregunta(s)
                  </Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  closeButton: {
    fontSize: 16,
    color: Colors.primary,
    fontWeight: '600',
  },
  body: {
    padding: 20,
  },
  inputGroup: {
    gap: 8,
    marginBottom: 16,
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
  countContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  countButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countButtonDisabled: {
    opacity: 0.4,
  },
  countButtonText: {
    fontSize: 24,
    color: Colors.onPrimary,
    fontWeight: '600',
    lineHeight: 28,
  },
  countButtonTextDisabled: {
    color: Colors.onPrimary,
  },
  countValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    minWidth: 40,
    textAlign: 'center',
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
  generateButton: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  generateButtonText: {
    color: Colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  apiError: {
    fontSize: 14,
    color: Colors.danger,
    textAlign: 'center',
    padding: 12,
    backgroundColor: Colors.dangerBackground,
    borderRadius: 8,
    marginBottom: 16,
  },
  resultSection: {
    gap: 12,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.success,
    marginBottom: 4,
  },
  questionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  questionNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  questionText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  optionsList: {
    gap: 4,
  },
  optionText: {
    fontSize: 13,
    color: Colors.text,
  },
  correctOption: {
    color: Colors.success,
    fontWeight: '700',
  },
  addButton: {
    backgroundColor: Colors.success,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  addButtonText: {
    color: Colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
});
