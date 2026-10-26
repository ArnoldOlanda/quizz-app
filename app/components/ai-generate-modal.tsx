import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView } from 'react-native-gesture-handler';
import {
  BottomSheetModal,
  BottomSheetBackdrop,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';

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

// Stable identities: recreating the array on every render makes the sheet
// re-evaluate its detents for no reason.
const FORM_SNAP_POINTS = ['60%'];
const RESULTS_SNAP_POINTS = ['90%'];

type ModalView = 'form' | 'generating' | 'results';

export function AiGenerateModal({ visible, onClose, onAddQuestions }: AiGenerateModalProps) {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.MEDIUM);
  const [generatedQuestions, setGeneratedQuestions] = useState<CreateQuestionFormData[] | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [view, setView] = useState<ModalView>('form');

  const sheetRef = useRef<BottomSheetModal>(null);
  const generateMutation = useGenerateQuestions();

  const snapPoints = view === 'form' ? FORM_SNAP_POINTS : RESULTS_SNAP_POINTS;

  useEffect(() => {
    if (visible) {
      sheetRef.current?.present();
    } else {
      sheetRef.current?.dismiss();
    }
  }, [visible]);

  useEffect(() => {
    if (visible && sheetRef.current) {
      requestAnimationFrame(() => {
        sheetRef.current?.snapToIndex(0);
      });
    }
  }, [view, visible]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
      />
    ),
    [],
  );

  const handleClose = useCallback(() => {
    setTopic('');
    setCount(5);
    setDifficulty(Difficulty.MEDIUM);
    setGeneratedQuestions(null);
    setLocalError(null);
    setView('form');
    generateMutation.reset();
    onClose();
  }, [generateMutation, onClose]);

  const handleGenerate = () => {
    if (!topic.trim()) {
      setLocalError('Ingresá un tema para generar preguntas');
      return;
    }
    setLocalError(null);
    setView('generating');
    setGeneratedQuestions(null);
    generateMutation.mutate(
      { topic: topic.trim(), count, difficulty },
      {
        onSuccess: (questions) => {
          setGeneratedQuestions(questions);
          setView('results');
        },
        onError: () => {
          setView('form');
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

  const mutationErrorMessage =
    generateMutation.error instanceof Error
      ? generateMutation.error.message
      : generateMutation.error
        ? 'Error al generar preguntas'
        : null;

  const isPending = generateMutation.isPending;
  const showSkeleton = isPending && !generatedQuestions;

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      // The sheet's pan gesture competes with the list's scroll gesture on
      // Android and the scrollable stays locked (gorhom#1801). Disabling it
      // unlocks the content; the handle still drags the sheet and the
      // backdrop still closes it.
      enableContentPanningGesture={false}
      onDismiss={handleClose}
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.sheetBackground}
      handleIndicatorStyle={styles.handleIndicator}
      topInset={20}
    >
<BottomSheetView style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Generar con IA</Text>
            <Text style={styles.subtitle}>
              {view === 'generating'
                ? 'Generando preguntas con IA...'
                : view === 'results'
                  ? 'Preguntas listas para agregar'
                  : 'Configurá la generación automática'}
            </Text>
          </View>
          <Pressable
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            onPress={handleClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.closeButtonPressed,
            ]}
          >
            <Ionicons name="close" size={22} color={Colors.text} />
          </Pressable>
        </View>

        {view === 'form' && (
          <View style={styles.body}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Tema</Text>
              <TextInput
                style={[styles.input, localError && styles.inputError]}
                placeholder="Ej: Capitales del mundo, Física cuántica..."
                placeholderTextColor={Colors.textMuted}
                value={topic}
                onChangeText={(text) => {
                  setTopic(text);
                  if (localError) setLocalError(null);
                }}
              />
              {localError && <Text style={styles.fieldError}>{localError}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Cantidad de preguntas</Text>
              <View style={styles.countContainer}>
                <Pressable
                  style={[styles.countButton, count <= 1 && styles.countButtonDisabled]}
                  onPress={() => setCount(Math.max(1, count - 1))}
                  disabled={count <= 1}
                >
                  <Text
                    style={[
                      styles.countButtonText,
                      count <= 1 && styles.countButtonTextDisabled,
                    ]}
                  >
                    -
                  </Text>
                </Pressable>
                <Text style={styles.countValue}>{count}</Text>
                <Pressable
                  style={[styles.countButton, count >= 20 && styles.countButtonDisabled]}
                  onPress={() => setCount(Math.min(20, count + 1))}
                  disabled={count >= 20}
                >
                  <Text
                    style={[
                      styles.countButtonText,
                      count >= 20 && styles.countButtonTextDisabled,
                    ]}
                  >
                    +
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Dificultad</Text>
              <View style={styles.difficultyContainer}>
                {DIFFICULTY_OPTIONS.map((option) => {
                  const isActive = difficulty === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      style={[styles.difficultyButton, isActive && styles.difficultyButtonActive]}
                      onPress={() => setDifficulty(option.value)}
                    >
                      <Text
                        style={[
                          styles.difficultyButtonText,
                          isActive && styles.difficultyButtonTextActive,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable style={styles.generateButton} onPress={handleGenerate}>
              <Text style={styles.generateButtonText}>✨ Generar</Text>
            </Pressable>

            {mutationErrorMessage && (
              <Text style={styles.apiError}>{mutationErrorMessage}</Text>
            )}
          </View>
        )}

        {view === 'generating' && (
          <View style={styles.generatingBody}>
            <SkeletonLoader count={count} />
            {mutationErrorMessage && (
              <Text style={styles.apiError}>{mutationErrorMessage}</Text>
            )}
          </View>
        )}

        {view === 'results' && generatedQuestions && (
          <>
            <ScrollView
              style={styles.questionsScroll}
              contentContainerStyle={styles.questionsScrollContent}
              showsVerticalScrollIndicator
            >
              <Text style={styles.resultTitle}>
                {generatedQuestions.length} pregunta(s) generada(s)
              </Text>

              {generatedQuestions.map((q, index) => (
                <View key={index} style={styles.questionCard}>
                  <Text style={styles.questionNumber}>#{index + 1}</Text>
                  <Text style={styles.questionText}>{q.question}</Text>
                  <View style={styles.optionsList}>
                    <Text
                      style={[styles.optionText, q.answer === 'A' && styles.correctOption]}
                    >
                      A) {q.optionA}
                    </Text>
                    <Text
                      style={[styles.optionText, q.answer === 'B' && styles.correctOption]}
                    >
                      B) {q.optionB}
                    </Text>
                    <Text
                      style={[styles.optionText, q.answer === 'C' && styles.correctOption]}
                    >
                      C) {q.optionC}
                    </Text>
                    <Text
                      style={[styles.optionText, q.answer === 'D' && styles.correctOption]}
                    >
                      D) {q.optionD}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            <View style={styles.footer}>
              <Pressable style={styles.addButton} onPress={handleAddAll}>
                <Text style={styles.addButtonText}>
                  Agregar {generatedQuestions.length} pregunta(s)
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </BottomSheetView>
    </BottomSheetModal>
  );
}

interface SkeletonLoaderProps {
  count: number;
}

function SkeletonLoader({ count }: SkeletonLoaderProps) {
  const pulse = useRef(new Animated.Value(0.35)).current;
  const cardCount = Math.min(Math.max(count, 3), 5);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.35,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.skeletonSection}>
      <Text style={styles.skeletonHeader}>
        ✨ Generando {count} pregunta(s) con IA...
      </Text>
      {Array.from({ length: cardCount }).map((_, i) => (
        <Animated.View
          key={i}
          style={[styles.skeletonCard, { opacity: pulse }]}
        >
          <Animated.View style={[styles.skeletonLine, styles.skeletonNumber, { opacity: pulse }]} />
          <Animated.View style={[styles.skeletonLine, styles.skeletonTitle, { opacity: pulse }]} />
          <Animated.View style={[styles.skeletonLine, styles.skeletonOption, { opacity: pulse }]} />
          <Animated.View style={[styles.skeletonLine, styles.skeletonOption, { opacity: pulse }]} />
          <Animated.View style={[styles.skeletonLine, styles.skeletonOption, { opacity: pulse }]} />
          <Animated.View style={[styles.skeletonLine, styles.skeletonOption, { opacity: pulse }]} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  handleIndicator: {
    backgroundColor: Colors.borderStrong,
    width: 40,
  },
  content: {
    // `height: '100%'` is required: with `flex: 1` the scrollable does not
    // resolve against the animated sheet height and the list cannot be
    // scrolled (gorhom/react-native-bottom-sheet#2559).
    height: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexShrink: 0,
  },
  questionsScroll: {
    flex: 1,
  },
  questionsScrollContent: {
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  headerText: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 4,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceMuted,
  },
  closeButtonPressed: {
    opacity: 0.7,
  },
  body: {
    padding: 20,
    paddingBottom: 40,
  },
  generatingBody: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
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
    backgroundColor: Colors.background,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  fieldError: {
    fontSize: 12,
    color: Colors.danger,
    marginTop: 4,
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
    backgroundColor: Colors.background,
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
  },
  addButtonText: {
    color: Colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  skeletonSection: {
    gap: 12,
    marginTop: 4,
  },
  skeletonHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 4,
  },
  skeletonCard: {
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  skeletonLine: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 4,
  },
  skeletonNumber: {
    width: 40,
    height: 10,
  },
  skeletonTitle: {
    width: '85%',
    height: 14,
    marginBottom: 4,
  },
  skeletonOption: {
    width: '60%',
    height: 11,
  },
});