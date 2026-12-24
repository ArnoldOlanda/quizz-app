import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuiz, useQuestions } from '@/hooks/use-quiz';
import { AnswerOption as AnswerOptionValue, Difficulty, type Question } from '@/types';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';
import {
  AnswerOption,
  type AnswerOptionState,
} from '@/components/ui/answer-option';
import { AppButton } from '@/components/ui/app-button';
import { DifficultyTag } from '@/components/ui/difficulty-tag';
import { EmptyState } from '@/components/ui/empty-state';
import { RondaRail } from '@/components/ui/ronda-rail';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Surface } from '@/components/ui/surface';

/*
 * The solo practice round of the "Mesa de ronda" direction.
 *
 * It reads like the live round: one rail carries the position of the round,
 * the four answers stay identical until there is an outcome to report, and
 * every state is written out. There is no timer here, so the rail says
 * "Sin límite" and the amber accent only marks the round itself.
 */

const FEEDBACK_DELAY_MS = 1800;

const OPTION_LETTERS = [
  AnswerOptionValue.A,
  AnswerOptionValue.B,
  AnswerOptionValue.C,
  AnswerOptionValue.D,
] as const;

type Phase = 'loading' | 'playing' | 'feedback' | 'results';

interface AnsweredQuestion {
  question: Question;
  selectedOption: AnswerOptionValue | null;
  isCorrect: boolean;
}

/** Text of an option, addressed by its letter. */
function optionText(question: Question, letter: string): string {
  switch (letter) {
    case AnswerOptionValue.A:
      return question.optionA;
    case AnswerOptionValue.B:
      return question.optionB;
    case AnswerOptionValue.C:
      return question.optionC;
    case AnswerOptionValue.D:
      return question.optionD;
    default:
      return '';
  }
}

export default function PracticeScreen() {
  const { quizId } = useLocalSearchParams<{ quizId: string }>();

  const { data: quiz, isLoading: isQuizLoading } = useQuiz(quizId);
  const { data: questions, isLoading: isQuestionsLoading } = useQuestions(quizId);

  const insets = useSafeAreaInsets();

  const [storedPhase, setPhase] = useState<Phase>('loading');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<AnswerOptionValue | null>(
    null
  );
  const [answered, setAnswered] = useState<AnsweredQuestion[]>([]);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The first load ends the 'loading' phase; derived, not synced in an effect.
  const phase: Phase =
    storedPhase === 'loading' && !isQuizLoading && !isQuestionsLoading
      ? 'playing'
      : storedPhase;

  useEffect(() => {
    return () => {
      if (advanceTimer.current) {
        clearTimeout(advanceTimer.current);
      }
    };
  }, []);

  const currentQuestion = questions?.[currentIndex];

  const clearAdvanceTimer = () => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
  };

  const handleAnswer = (option: AnswerOptionValue) => {
    if (phase !== 'playing' || !currentQuestion) return;

    const isCorrect = option === currentQuestion.answer;
    setSelectedOption(option);
    setAnswered((prev) => [
      ...prev,
      { question: currentQuestion, selectedOption: option, isCorrect },
    ]);
    setPhase('feedback');

    advanceTimer.current = setTimeout(() => {
      if (currentIndex + 1 < (questions?.length ?? 0)) {
        setCurrentIndex((i) => i + 1);
        setSelectedOption(null);
        setPhase('playing');
      } else {
        setPhase('results');
      }
    }, FEEDBACK_DELAY_MS);
  };

  const handleNext = () => {
    clearAdvanceTimer();
    if (currentIndex + 1 < (questions?.length ?? 0)) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setPhase('playing');
    } else {
      setPhase('results');
    }
  };

  const handleRestart = () => {
    clearAdvanceTimer();
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswered([]);
    setPhase('playing');
  };

  const handleBackHome = () => {
    clearAdvanceTimer();
    router.replace('/(app)');
  };

  /**
   * The state of one option. The options stay identical until there is an
   * outcome to report, and every outcome is written out by the primitive.
   */
  const getOptionState = (letter: AnswerOptionValue): AnswerOptionState => {
    if (phase !== 'feedback' || !currentQuestion) {
      return 'idle';
    }

    if (letter === currentQuestion.answer) {
      return 'correct';
    }

    if (letter === selectedOption) {
      return 'incorrect';
    }

    return 'disabled';
  };

  if (isQuizLoading || isQuestionsLoading || phase === 'loading' || !questions) {
    return (
      <View
        testID="practice-loading"
        style={[styles.center, { paddingTop: insets.top }]}
      >
        <ActivityIndicator size="large" color={colors.text} />
        <Text style={styles.loadingText}>Cargando quiz...</Text>
      </View>
    );
  }

  if (!questions || questions.length === 0) {
    return (
      <View
        testID="practice-empty"
        style={[styles.center, { paddingTop: insets.top }]}
      >
        <EmptyState
          title="No hay preguntas"
          description="Este quiz no tiene preguntas todavía."
          action={
            <AppButton
              label="Volver al inicio"
              onPress={handleBackHome}
              variant="secondary"
            />
          }
        />
      </View>
    );
  }

  if (phase === 'results') {
    return (
      <ResultsView
        quizName={quiz?.name ?? 'Quiz'}
        difficulty={quiz?.difficulty ?? Difficulty.MEDIUM}
        answered={answered}
        onRestart={handleRestart}
        onBackHome={handleBackHome}
      />
    );
  }

  const correctLetter = currentQuestion
    ? currentQuestion.answer
    : AnswerOptionValue.A;
  const correctText = currentQuestion ? optionText(currentQuestion, correctLetter) : '';
  const isCorrectPick = selectedOption === correctLetter;

  return (
    <View testID="practice-root" style={styles.root}>
      <View
        testID="practice-top"
        style={[styles.topBar, { paddingTop: insets.top + spacing.md }]}
      >
        <View style={styles.topBarInfo}>
          <Text style={styles.modeLabel}>Modo práctica</Text>
          <Text style={styles.quizName}>{quiz?.name ?? 'Quiz'}</Text>
        </View>

        <AppButton
          label="Salir"
          onPress={handleBackHome}
          variant="ghost"
          size="small"
        />
      </View>

      <View style={styles.top}>
        <RondaRail
          currentQuestion={currentIndex + 1}
          totalQuestions={questions.length}
          remainingSeconds={0}
          timeLimitSeconds={0}
        />
      </View>

      {currentQuestion ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Surface tone="raised" style={styles.question}>
            <Text style={styles.questionText}>{currentQuestion.question}</Text>
          </Surface>

          {phase === 'feedback' ? (
            <Surface testID="practice-feedback" style={styles.feedback}>
              <Text
                style={[
                  styles.feedbackTitle,
                  isCorrectPick ? styles.feedbackCorrect : styles.feedbackIncorrect,
                ]}
              >
                {isCorrectPick ? 'Correcto' : 'Incorrecto'}
              </Text>

              <Text style={styles.feedbackAnswer}>
                {`La respuesta correcta era: ${correctText}`}
              </Text>
            </Surface>
          ) : null}

          <View style={styles.options}>
            {OPTION_LETTERS.map((letter) => (
              <AnswerOption
                key={letter}
                letter={letter}
                text={optionText(currentQuestion, letter)}
                state={getOptionState(letter)}
                onPress={() => handleAnswer(letter)}
              />
            ))}
          </View>

          {phase === 'feedback' ? (
            <AppButton
              testID="practice-next"
              label="Siguiente"
              onPress={handleNext}
              variant="primary"
              fullWidth
            />
          ) : null}
        </ScrollView>
      ) : null}
    </View>
  );
}

interface ResultsViewProps {
  quizName: string;
  difficulty: Difficulty;
  answered: AnsweredQuestion[];
  onRestart: () => void;
  onBackHome: () => void;
}

function ResultsView({
  quizName,
  difficulty,
  answered,
  onRestart,
  onBackHome,
}: ResultsViewProps) {
  const insets = useSafeAreaInsets();

  const total = answered.length;
  const correct = answered.filter((a) => a.isCorrect).length;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <View testID="practice-root" style={styles.root}>
      <ScreenHeader
        testID="practice-results-header"
        title="¡Práctica terminada!"
        subtitle={quizName}
        action={<DifficultyTag difficulty={difficulty} />}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Surface testID="practice-figures" style={styles.figuresBlock}>
          <View style={styles.figures}>
            <View style={styles.figure}>
              <Text style={styles.figureValue}>{correct}</Text>
              <Text style={styles.figureLabel}>Correctas</Text>
            </View>

            <View style={styles.figure}>
              <Text style={styles.figureValue}>{total - correct}</Text>
              <Text style={styles.figureLabel}>Incorrectas</Text>
            </View>

            <View style={styles.figure}>
              <Text style={styles.figureValue}>{`${accuracy}%`}</Text>
              <Text style={styles.figureLabel}>Precisión</Text>
            </View>
          </View>
        </Surface>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Repaso</Text>

          <View style={styles.reviewRows}>
            {answered.map((entry, index) => {
              const correctOption = entry.question.answer;

              return (
                <View
                  key={`${entry.question.id}-${index}`}
                  testID={`practice-review-${index}`}
                  style={styles.reviewRow}
                >
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewIndex}>{`Pregunta ${index + 1}`}</Text>

                    <Text
                      style={
                        entry.isCorrect
                          ? styles.reviewCorrect
                          : styles.reviewIncorrect
                      }
                    >
                      {entry.isCorrect ? 'Correcta' : 'Incorrecta'}
                    </Text>
                  </View>

                  <Text style={styles.reviewQuestion}>
                    {entry.question.question}
                  </Text>

                  {entry.selectedOption ? (
                    <Text style={styles.reviewPick}>
                      {`Tu respuesta: ${entry.selectedOption} — ${optionText(
                        entry.question,
                        entry.selectedOption
                      )}`}
                    </Text>
                  ) : null}

                  <Text style={styles.reviewAnswer}>
                    {`Correcta: ${correctOption} — ${optionText(
                      entry.question,
                      correctOption
                    )}`}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <AppButton
          label="Volver al inicio"
          onPress={onBackHome}
          variant="secondary"
          style={styles.footerButton}
        />

        <AppButton
          label="Otra vez"
          onPress={onRestart}
          variant="primary"
          style={styles.footerButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.canvas,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  topBarInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  modeLabel: {
    color: colors.textSubtle,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.caption,
  },
  quizName: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.body,
  },
  top: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  question: {
    paddingVertical: spacing.xl,
  },
  questionText: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
    textAlign: 'center',
  },
  options: {
    gap: spacing.md,
  },
  feedback: {
    gap: spacing.sm,
  },
  feedbackTitle: {
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.title,
  },
  feedbackCorrect: {
    color: colors.success,
  },
  feedbackIncorrect: {
    color: colors.danger,
  },
  feedbackAnswer: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
  figuresBlock: {
    paddingVertical: spacing.lg,
  },
  figures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  figure: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  figureValue: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.title,
  },
  figureLabel: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
  },
  reviewRows: {
    gap: spacing.sm,
  },
  reviewRow: {
    gap: spacing.xs,
    minHeight: 56,
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  reviewIndex: {
    color: colors.textSubtle,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.caption,
  },
  reviewCorrect: {
    color: colors.success,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.caption,
  },
  reviewIncorrect: {
    color: colors.danger,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.caption,
  },
  reviewQuestion: {
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
  reviewPick: {
    color: colors.accent,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
  reviewAnswer: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.canvas,
  },
  footerButton: {
    flex: 1,
  },
});
