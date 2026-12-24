import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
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
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';

import { AppButton } from './ui/app-button';
import { TextField } from './ui/text-field';

interface AiGenerateModalProps {
  visible: boolean;
  /** Name of the quiz: it travels as the topic of the generation. */
  quizName: string;
  /** Difficulty of the quiz: the generated questions inherit it. */
  difficulty: Difficulty;
  onClose: () => void;
  onAddQuestions: (questions: CreateQuestionFormData[]) => void;
}


// Stable identities: recreating the array on every render makes the sheet
// re-evaluate its detents for no reason.
const FORM_SNAP_POINTS = ['50%'];
const RESULTS_SNAP_POINTS = ['90%'];

const MIN_QUESTIONS = 1;
const MAX_QUESTIONS = 20;

type ModalView = 'form' | 'generating' | 'results';

/**
 * AI generation sheet for the authoring flow.
 *
 * The sheet keeps its three views, its detents and its copy; only the
 * presentation moves to the "Mesa de ronda" tokens. The topic travels through
 * the shared `TextField`, the actions through the shared `AppButton`, and
 * every state — the selected difficulty, the correct option, a failed
 * generation — is written out instead of being carried by color alone.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */
export function AiGenerateModal({ visible, quizName, difficulty, onClose, onAddQuestions }: AiGenerateModalProps) {
  const [description, setDescription] = useState('');
  const [count, setCount] = useState(5);
  const [generatedQuestions, setGeneratedQuestions] = useState<CreateQuestionFormData[] | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [view, setView] = useState<ModalView>('form');

  const sheetRef = useRef<BottomSheetModal>(null);
  const generateMutation = useGenerateQuestions();

  const snapPoints = view !== 'results' ? FORM_SNAP_POINTS : RESULTS_SNAP_POINTS;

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
    setDescription('');
    setCount(5);
    setGeneratedQuestions(null);
    setLocalError(null);
    setView('form');
    generateMutation.reset();
    onClose();
  }, [generateMutation, onClose]);

  const handleGenerate = () => {
    setLocalError(null);
    const details = description.trim();
    setView('generating');
    setGeneratedQuestions(null);
    generateMutation.mutate(
      { topic: quizName, count, difficulty, ...(details ? { description: details } : {}) },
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


  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      // The sheet is short: it moves up with the keyboard, whole.
      keyboardBehavior="interactive"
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
                  ? 'Esto puede tardar unos segundos'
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
              <Ionicons name="close" size={18} color={colors.textMuted} />
            </Pressable>
          </View>

          {view === 'form' && (
            <View style={styles.body}>
              <View style={styles.inputGroup}>
                <TextField
                  label="Descripción"
                  placeholder="Ej: Capitales de Europa y Asia, con foco en las menos conocidas"
                  helperText="Opcional. Contanos qué querés que cubra el quiz."
                  value={description}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  maxLength={500}
                  error={localError ?? undefined}
                  onChangeText={(text) => {
                    setDescription(text);
                    if (localError) setLocalError(null);
                  }}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Cantidad de preguntas</Text>
                <View style={styles.countContainer}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Menos preguntas"
                    accessibilityState={{ disabled: count <= MIN_QUESTIONS }}
                    style={[
                      styles.countButton,
                      count <= MIN_QUESTIONS && styles.countButtonDisabled,
                    ]}
                    onPress={() => setCount(Math.max(MIN_QUESTIONS, count - 1))}
                    disabled={count <= MIN_QUESTIONS}
                  >
                    <Text
                      style={[
                        styles.countButtonText,
                        count <= MIN_QUESTIONS && styles.countButtonTextDisabled,
                      ]}
                    >
                      -
                    </Text>
                  </Pressable>
                  <Text style={styles.countValue}>{count}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Más preguntas"
                    accessibilityState={{ disabled: count >= MAX_QUESTIONS }}
                    style={[
                      styles.countButton,
                      count >= MAX_QUESTIONS && styles.countButtonDisabled,
                    ]}
                    onPress={() => setCount(Math.min(MAX_QUESTIONS, count + 1))}
                    disabled={count >= MAX_QUESTIONS}
                  >
                    <Text
                      style={[
                        styles.countButtonText,
                        count >= MAX_QUESTIONS && styles.countButtonTextDisabled,
                      ]}
                    >
                      +
                    </Text>
                  </Pressable>
                </View>
              </View>

              <AppButton
                label="Generar"
                icon="sparkles"
                fullWidth
                onPress={handleGenerate}
                style={styles.generateButton}
              />

              {mutationErrorMessage && (
                <Text accessibilityRole="alert" style={styles.apiError}>
                  {mutationErrorMessage}
                </Text>
              )}
            </View>
          )}

          {view === 'generating' && (
            <View style={styles.generatingBody}>
              <GeneratingIndicator />
              {mutationErrorMessage && (
                <Text accessibilityRole="alert" style={styles.apiError}>
                  {mutationErrorMessage}
                </Text>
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
                      {(
                        [
                          ['A', q.optionA],
                          ['B', q.optionB],
                          ['C', q.optionC],
                          ['D', q.optionD],
                        ] as const
                      ).map(([letter, text]) => {
                        const isCorrect = q.answer === letter;
                        return (
                          <View
                            key={letter}
                            style={[
                              styles.optionRow,
                              isCorrect && styles.optionRowCorrect,
                            ]}
                          >
                            <Text
                              style={[
                                styles.optionText,
                                isCorrect && styles.correctOption,
                              ]}
                            >
                              {`${letter}) ${text}`}
                            </Text>
                            {isCorrect ? (
                              <Text style={styles.correctSign}>Correcta</Text>
                            ) : null}
                          </View>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </ScrollView>

              <View style={styles.footer}>
                <AppButton
                  label={`Agregar ${generatedQuestions.length} pregunta(s)`}
                  fullWidth
                  onPress={handleAddAll}
                />
              </View>
            </>
          )}
      </BottomSheetView>
    </BottomSheetModal>
  );
}

/** AI sparkle that spins while the text beside it breathes. */
function GeneratingIndicator() {
  const [spin] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    spinLoop.start();
    pulseLoop.start();
    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [spin, pulse]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View
      style={styles.generatingIndicator}
      accessibilityRole="progressbar"
      accessibilityLabel="Generando preguntas"
    >
      <Animated.View style={{ transform: [{ rotate }], opacity: pulse }}>
        <Ionicons name="sparkles" size={40} color={colors.text} />
      </Animated.View>
      <Animated.Text style={[styles.generatingText, { opacity: pulse }]}>
        Generando preguntas…
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
  },
  handleIndicator: {
    backgroundColor: colors.borderStrong,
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
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexShrink: 0,
  },
  questionsScroll: {
    flex: 1,
  },
  questionsScrollContent: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  headerText: {
    flex: 1,
    paddingRight: spacing.md,
  },
  title: {
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  closeButton: {
    width: spacing.xxxl,
    height: spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonPressed: {
    opacity: 0.7,
  },
  body: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  generatingBody: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  inputGroup: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  label: {
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
    color: colors.textMuted,
  },
  countContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  countButton: {
    width: spacing.xxxl,
    height: spacing.xxxl,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countButtonDisabled: {
    opacity: 0.4,
  },
  countButtonText: {
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
    color: colors.text,
    lineHeight: fontSizes.heading + spacing.xs,
  },
  countButtonTextDisabled: {
    color: colors.textSubtle,
  },
  countValue: {
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
    color: colors.text,
    minWidth: spacing.xxl,
    textAlign: 'center',
  },
  generateButton: {
    marginBottom: spacing.lg,
  },
  apiError: {
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
    color: colors.danger,
    textAlign: 'center',
    padding: spacing.md,
    backgroundColor: colors.dangerSurface,
    borderRadius: radii.sm,
    marginBottom: spacing.lg,
  },
  resultTitle: {
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.label,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  questionCard: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  questionNumber: {
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.caption,
    color: colors.textSubtle,
  },
  questionText: {
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
    color: colors.text,
  },
  optionsList: {
    gap: spacing.xs,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
  },
  optionRowCorrect: {
    backgroundColor: colors.successSurface,
  },
  optionText: {
    flex: 1,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
    color: colors.text,
  },
  correctOption: {
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
  },
  correctSign: {
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.caption,
    color: colors.success,
  },
  generatingIndicator: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxxl,
  },
  generatingText: {
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
    color: colors.textMuted,
  },
});
