import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useQuiz, useQuestions } from '@/hooks/use-quiz';
import { Difficulty, type Question } from '@/types';
import { Colors } from '@/constants/theme';

const FEEDBACK_DELAY_MS = 1800;

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  [Difficulty.EASY]: 'Fácil',
  [Difficulty.MEDIUM]: 'Media',
  [Difficulty.HARD]: 'Difícil',
};

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  [Difficulty.EASY]: Colors.success,
  [Difficulty.MEDIUM]: Colors.warning,
  [Difficulty.HARD]: Colors.danger,
};

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;
const OPTION_COLORS = [Colors.danger, Colors.info, Colors.warning, Colors.success];

type Phase = 'loading' | 'playing' | 'feedback' | 'results';

interface AnsweredQuestion {
  question: Question;
  selectedOption: string | null;
  isCorrect: boolean;
}

export default function PracticeScreen() {
  const { quizId } = useLocalSearchParams<{ quizId: string }>();
  const router = useRouter();

  const { data: quiz, isLoading: isQuizLoading } = useQuiz(quizId);
  const { data: questions, isLoading: isQuestionsLoading } = useQuestions(quizId);

  const [phase, setPhase] = useState<Phase>('loading');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answered, setAnswered] = useState<AnsweredQuestion[]>([]);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isQuizLoading && !isQuestionsLoading) {
      if (questions && questions.length > 0) {
        setPhase('playing');
      } else {
        setPhase('loading');
      }
    }
  }, [isQuizLoading, isQuestionsLoading, questions]);

  useEffect(() => {
    return () => {
      if (advanceTimer.current) {
        clearTimeout(advanceTimer.current);
      }
    };
  }, []);

  const currentQuestion = questions?.[currentIndex];

  const handleAnswer = (option: string) => {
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
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    if (currentIndex + 1 < (questions?.length ?? 0)) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setPhase('playing');
    } else {
      setPhase('results');
    }
  };

  const handleRestart = () => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswered([]);
    setPhase('playing');
  };

  const handleBackHome = () => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
    }
    router.replace('/(app)');
  };

  if (isQuizLoading || isQuestionsLoading || phase === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Cargando quiz...</Text>
      </View>
    );
  }

  if (!questions || questions.length === 0) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.textMuted} />
        <Text style={styles.emptyTitle}>No hay preguntas</Text>
        <Text style={styles.emptyText}>
          Este quiz no tiene preguntas todavía.
        </Text>
        <Pressable style={styles.backButton} onPress={handleBackHome}>
          <Text style={styles.backButtonText}>Volver al inicio</Text>
        </Pressable>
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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.progressBadge}>
          <Text style={styles.progressText}>
            {currentIndex + 1} / {questions.length}
          </Text>
        </View>
        <View style={styles.progressBarTrack}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${((currentIndex + (phase === 'feedback' ? 1 : 0)) / questions.length) * 100}%`,
              },
            ]}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Salir"
          onPress={handleBackHome}
          hitSlop={12}
          style={styles.exitButton}
        >
          <Ionicons name="close" size={20} color={Colors.onPrimary} />
        </Pressable>
      </View>

      {currentQuestion && (
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
        >
          <Text style={styles.modeLabel}>Modo práctica</Text>
          <Text style={styles.quizName}>{quiz?.name}</Text>

          <View style={styles.questionCard}>
            <Text style={styles.questionText}>{currentQuestion.question}</Text>
          </View>

          <View style={styles.optionsContainer}>
            {(['optionA', 'optionB', 'optionC', 'optionD'] as const).map(
              (key, index) => {
                const optionLetter = OPTION_LABELS[index];
                const optionText = currentQuestion[key];
                const isSelected = selectedOption === optionLetter;
                const isCorrectOption =
                  currentQuestion.answer === optionLetter;

                return (
                  <Pressable
                    key={optionLetter}
                    accessibilityRole="button"
                    accessibilityLabel={`Opción ${optionLetter}: ${optionText}`}
                    onPress={() => handleAnswer(optionLetter)}
                    disabled={phase !== 'playing'}
                    style={({ pressed }) => [
                      styles.option,
                      {
                        backgroundColor:
                          phase === 'feedback' && isCorrectOption
                            ? Colors.successBackground
                            : phase === 'feedback' && isSelected && !isCorrectOption
                              ? Colors.dangerBackground
                              : OPTION_COLORS[index] + '20',
                        borderColor:
                          phase === 'feedback' && isCorrectOption
                            ? Colors.success
                            : phase === 'feedback' && isSelected && !isCorrectOption
                              ? Colors.danger
                              : OPTION_COLORS[index],
                      },
                      pressed && phase === 'playing' && styles.optionPressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.optionLabel,
                        { backgroundColor: OPTION_COLORS[index] },
                      ]}
                    >
                      <Text style={styles.optionLabelText}>{optionLetter}</Text>
                    </View>
                    <Text style={styles.optionText}>{optionText}</Text>
                    {phase === 'feedback' && isCorrectOption && (
                      <Ionicons
                        name="checkmark-circle"
                        size={22}
                        color={Colors.success}
                      />
                    )}
                    {phase === 'feedback' && isSelected && !isCorrectOption && (
                      <Ionicons
                        name="close-circle"
                        size={22}
                        color={Colors.danger}
                      />
                    )}
                  </Pressable>
                );
              },
            )}
          </View>

          {phase === 'feedback' && (
            <Pressable
              style={styles.skipButton}
              onPress={handleNext}
              accessibilityRole="button"
              accessibilityLabel="Siguiente pregunta"
            >
              <Text style={styles.skipButtonText}>Siguiente</Text>
              <Ionicons
                name="arrow-forward"
                size={16}
                color={Colors.onPrimary}
              />
            </Pressable>
          )}
        </ScrollView>
      )}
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
  const total = answered.length;
  const correct = answered.filter((a) => a.isCorrect).length;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.resultsHeader}>
        <Ionicons name="school" size={48} color={Colors.onPrimary} />
        <Text style={styles.resultsTitle}>¡Práctica terminada!</Text>
        <Text style={styles.resultsQuizName}>{quizName}</Text>
        <View
          style={[
            styles.difficultyBadge,
            { backgroundColor: DIFFICULTY_COLORS[difficulty] },
          ]}
        >
          <Text style={styles.difficultyBadgeText}>
            {DIFFICULTY_LABELS[difficulty]}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.resultsContent}
      >
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{correct}</Text>
            <Text style={styles.statLabel}>Correctas</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{total - correct}</Text>
            <Text style={styles.statLabel}>Incorrectas</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{accuracy}%</Text>
            <Text style={styles.statLabel}>Precisión</Text>
          </View>
        </View>

        <View style={styles.reviewSection}>
          <Text style={styles.reviewTitle}>Repaso</Text>
          {answered.map((entry, index) => {
            const correctLetter = entry.question.answer;
            return (
              <View
                key={`${entry.question.id}-${index}`}
                style={[
                  styles.reviewItem,
                  {
                    borderLeftColor: entry.isCorrect
                      ? Colors.success
                      : Colors.danger,
                  },
                ]}
              >
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewIndex}>Pregunta {index + 1}</Text>
                  <Ionicons
                    name={entry.isCorrect ? 'checkmark-circle' : 'close-circle'}
                    size={18}
                    color={entry.isCorrect ? Colors.success : Colors.danger}
                  />
                </View>
                <Text style={styles.reviewQuestion} numberOfLines={2}>
                  {entry.question.question}
                </Text>
                {!entry.isCorrect && entry.selectedOption && (
                  <Text style={styles.reviewWrong}>
                    Tu respuesta: {entry.selectedOption}
                  </Text>
                )}
                <Text style={styles.reviewRight}>
                  Correcta: {correctLetter}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          style={styles.secondaryButton}
          onPress={onBackHome}
          accessibilityRole="button"
          accessibilityLabel="Volver al inicio"
        >
          <Text style={styles.secondaryButtonText}>Volver al inicio</Text>
        </Pressable>
        <Pressable
          style={styles.primaryButton}
          onPress={onRestart}
          accessibilityRole="button"
          accessibilityLabel="Practicar de nuevo"
        >
          <Ionicons name="refresh" size={18} color={Colors.onPrimary} />
          <Text style={styles.primaryButtonText}>Otra vez</Text>
        </Pressable>
      </View>
    </View>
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
    padding: 24,
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: 14,
    fontSize: 15,
    color: Colors.textMuted,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 6,
    textAlign: 'center',
  },
  backButton: {
    marginTop: 24,
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  backButtonText: {
    color: Colors.onPrimary,
    fontWeight: '700',
    fontSize: 14,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 14,
    backgroundColor: Colors.surfaceMuted,
  },
  progressBadge: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  progressText: {
    color: Colors.onPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  progressBarTrack: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 4,
    overflow: 'hidden',
    marginHorizontal: 14,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  exitButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },

  content: {
    flex: 1,
  },
  contentInner: {
    padding: 20,
    paddingBottom: 32,
  },
  modeLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.textMuted,
    marginBottom: 4,
  },
  quizName: {
    fontSize: 14,
    color: Colors.textMuted,
    marginBottom: 16,
  },
  questionCard: {
    backgroundColor: Colors.surface,
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  questionText: {
    fontSize: 19,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
    lineHeight: 26,
  },
  optionsContainer: {
    gap: 12,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 2,
  },
  optionPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  optionLabel: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionLabelText: {
    color: Colors.onPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 18,
    backgroundColor: Colors.primary,
    borderRadius: 999,
    alignSelf: 'center',
  },
  skipButtonText: {
    color: Colors.onPrimary,
    fontWeight: '700',
    fontSize: 14,
  },

  resultsHeader: {
    paddingTop: 60,
    paddingBottom: 28,
    paddingHorizontal: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  resultsTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.onPrimary,
    marginTop: 12,
  },
  resultsQuizName: {
    fontSize: 14,
    color: Colors.onPrimary,
    opacity: 0.85,
    marginTop: 4,
    marginBottom: 12,
  },
  difficultyBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 4,
  },
  difficultyBadgeText: {
    color: Colors.onPrimary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  resultsContent: {
    padding: 20,
    paddingBottom: 32,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
  reviewSection: {
    marginBottom: 8,
  },
  reviewTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: Colors.textMuted,
    marginBottom: 12,
  },
  reviewItem: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  reviewIndex: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: Colors.textMuted,
  },
  reviewQuestion: {
    fontSize: 14,
    color: Colors.text,
    marginBottom: 6,
  },
  reviewWrong: {
    fontSize: 13,
    color: Colors.danger,
    marginTop: 2,
  },
  reviewRight: {
    fontSize: 13,
    color: Colors.success,
    marginTop: 2,
    fontWeight: '600',
  },

  footer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: Colors.surface,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryButtonText: {
    color: Colors.text,
    fontWeight: '700',
    fontSize: 14,
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: Colors.onPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
});
