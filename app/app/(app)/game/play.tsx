import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSocket } from '@/hooks/use-socket';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { useGameStore } from '@/stores/game.store';
import {
  AnswerOption as AnswerOptionValue,
  type QuestionStartedEvent,
  type QuestionEndedEvent,
  type LeaderboardUpdateEvent,
  type GameEndedEvent,
} from '@/types';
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
import { EmptyState } from '@/components/ui/empty-state';
import { RondaRail } from '@/components/ui/ronda-rail';
import { Surface } from '@/components/ui/surface';

/*
 * The live round of the "Mesa de ronda" direction.
 *
 * The round position and the time pressure are one continuous rail, the four
 * answers are identical until there is an outcome to report, and every state
 * is written out — no emoji, no per-option rainbow, no legacy palette.
 */
export default function PlayScreen() {
  const user = useAuthStore((s) => s.user);
  const room = useRoomStore((s) => s.room);
  const gameId = useGameStore((s) => s.gameId);
  const phase = useGameStore((s) => s.phase);
  const currentQuestion = useGameStore((s) => s.currentQuestion);
  const currentQuestionIndex = useGameStore((s) => s.currentQuestionIndex);
  const totalQuestions = useGameStore((s) => s.totalQuestions);
  const questionTimeLimit = useGameStore((s) => s.questionTimeLimit);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const myAnswer = useGameStore((s) => s.myAnswer);
  const answerSubmitted = useGameStore((s) => s.answerSubmitted);
  const isCorrect = useGameStore((s) => s.isCorrect);
  const correctAnswer = useGameStore((s) => s.correctAnswer);
  const leaderboard = useGameStore((s) => s.leaderboard);

  const insets = useSafeAreaInsets();
  const { on, emit } = useSocket();
  const isFocused = useIsFocused();
  const [questionStartTime, setQuestionStartTime] = useState<number>(0);

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    if (!room || !gameId) {
      router.replace('/(app)');
      return;
    }

    const unsubQuestionStarted = on('question-started', (data: QuestionStartedEvent) => {
      const question = {
        id: data.question.id,
        question: data.question.text,
        optionA: data.question.options[0],
        optionB: data.question.options[1],
        optionC: data.question.options[2],
        optionD: data.question.options[3],
        answer: '',
      };
      useGameStore.getState().startQuestion(question, data.questionNumber - 1, data.question.timeLimit);
      setQuestionStartTime(Date.now());
    });

    const unsubTimerUpdate = on('timer-update', (data: { timeRemaining: number }) => {
      useGameStore.getState().updateTimer(data.timeRemaining);
    });

    const unsubQuestionEnded = on('question-ended', (data: QuestionEndedEvent) => {
      useGameStore.getState().revealAnswer(data.correctAnswer);
    });

    const unsubLeaderboard = on('leaderboard-update', (data: LeaderboardUpdateEvent) => {
      useGameStore.getState().setLeaderboard(data.leaderboard);
    });

    const unsubGameEnded = on('game-ended', (data: GameEndedEvent) => {
      useGameStore.getState().endGame(data.statistics);
      useGameStore.getState().setLeaderboard(data.finalLeaderboard);
      router.push('/(app)/game/results');
    });

    return () => {
      unsubQuestionStarted();
      unsubTimerUpdate();
      unsubQuestionEnded();
      unsubLeaderboard();
      unsubGameEnded();
    };
  }, [isFocused, room, gameId, on]);

  const handleAnswer = async (option: AnswerOptionValue) => {
    if (!gameId || !currentQuestion || !user || answerSubmitted) return;

    const timeElapsed = (Date.now() - questionStartTime) / 1000;

    useGameStore.getState().submitAnswer(option);

    try {
      await emit('submit-answer', {
        gameId,
        questionId: currentQuestion.id,
        playerId: user.id,
        selectedOption: option,
        timeElapsed: Math.floor(timeElapsed),
      });
    } catch (error) {
      console.error('Error submitting answer:', error);
    }
  };

  /**
   * The state of one option. Options stay identical until there is an
   * outcome to report, and every outcome is written out by the primitive.
   */
  const getOptionState = (option: AnswerOptionValue): AnswerOptionState => {
    if (phase === 'answer-feedback') {
      if (option === correctAnswer) {
        return 'correct';
      }

      if (option === myAnswer && option !== correctAnswer) {
        return 'incorrect';
      }

      return 'disabled';
    }

    if (phase === 'question' && answerSubmitted) {
      return option === myAnswer ? 'selected' : 'disabled';
    }

    return 'idle';
  };

  const options = currentQuestion
    ? [
        { option: AnswerOptionValue.A, text: currentQuestion.optionA },
        { option: AnswerOptionValue.B, text: currentQuestion.optionB },
        { option: AnswerOptionValue.C, text: currentQuestion.optionC },
        { option: AnswerOptionValue.D, text: currentQuestion.optionD },
      ]
    : [];

  if (!currentQuestion && phase === 'waiting') {
    return (
      <View
        testID="play-root"
        style={[styles.root, { paddingTop: insets.top }]}
      >
        <EmptyState
          testID="play-waiting"
          style={styles.waiting}
          title="Preparando pregunta..."
        />
      </View>
    );
  }

  return (
    <View testID="play-root" style={styles.root}>
      <View
        testID="play-top"
        style={[styles.top, { paddingTop: insets.top + spacing.md }]}
      >
        <RondaRail
          currentQuestion={currentQuestionIndex + 1}
          totalQuestions={totalQuestions}
          remainingSeconds={timeRemaining}
          timeLimitSeconds={questionTimeLimit}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {phase === 'question' && currentQuestion && (
          <>
            <Surface tone="raised" style={styles.question}>
              <Text style={styles.questionText}>{currentQuestion.question}</Text>
            </Surface>

            <View style={styles.options}>
              {options.map(({ option, text }) => (
                <AnswerOption
                  key={option}
                  letter={option}
                  text={text}
                  state={getOptionState(option)}
                  onPress={() => handleAnswer(option)}
                />
              ))}
            </View>

            {answerSubmitted && (
              <View testID="answer-submitted" style={styles.notice}>
                <Text style={styles.noticeTitle}>Respuesta enviada</Text>
                <Text style={styles.noticeText}>
                  Esperando a que termine el tiempo para mostrar el resultado.
                </Text>
              </View>
            )}
          </>
        )}

        {phase === 'answer-feedback' && (
          <>
            <View style={styles.feedback}>
              {myAnswer === null ? (
                <>
                  <Text style={[styles.feedbackTitle, styles.feedbackTimeout]}>
                    Se acabó el tiempo
                  </Text>
                  <Text style={styles.correctAnswer}>
                    La respuesta correcta era: {correctAnswer}
                  </Text>
                </>
              ) : isCorrect ? (
                <Text style={[styles.feedbackTitle, styles.feedbackCorrect]}>
                  Correcto
                </Text>
              ) : (
                <>
                  <Text style={[styles.feedbackTitle, styles.feedbackIncorrect]}>
                    Incorrecto
                  </Text>
                  <Text style={styles.correctAnswer}>
                    La respuesta correcta era: {correctAnswer}
                  </Text>
                </>
              )}
            </View>

            <View style={styles.options}>
              {options.map(({ option, text }) => (
                <AnswerOption
                  key={option}
                  letter={option}
                  text={text}
                  state={getOptionState(option)}
                  onPress={() => handleAnswer(option)}
                />
              ))}
            </View>
          </>
        )}

        {phase === 'leaderboard' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ranking</Text>

            <View style={styles.leaderboard}>
              {[...leaderboard]
                .sort((a, b) => a.rank - b.rank || b.points - a.points)
                .slice(0, 5)
                .map((entry, index) => (
                  <View
                    key={entry.playerId}
                    testID={`leaderboard-row-${entry.playerId}`}
                    style={[
                      styles.leaderboardRow,
                      entry.playerId === user?.id && styles.leaderboardRowMe,
                    ]}
                  >
                    <Text style={styles.leaderboardRank}>{`#${index + 1}`}</Text>

                    <View style={styles.leaderboardInfo}>
                      <Text style={styles.leaderboardName}>
                        {entry.playerName}
                        {entry.playerId === user?.id && ' (vos)'}
                      </Text>
                      <Text style={styles.leaderboardStats}>
                        {entry.correctAnswers} correctas · {entry.points} pts
                      </Text>
                    </View>

                    <Text style={styles.leaderboardPoints}>{entry.points}</Text>
                  </View>
                ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  waiting: {
    flex: 1,
    justifyContent: 'center',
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
  notice: {
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  noticeTitle: {
    color: colors.text,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.body,
  },
  noticeText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
  feedback: {
    gap: spacing.sm,
    alignItems: 'center',
  },
  feedbackTitle: {
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.title,
    textAlign: 'center',
  },
  feedbackCorrect: {
    color: colors.success,
  },
  feedbackIncorrect: {
    color: colors.danger,
  },
  feedbackTimeout: {
    color: colors.warning,
  },
  correctAnswer: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
    textAlign: 'center',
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
  leaderboard: {
    gap: spacing.sm,
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  leaderboardRowMe: {
    backgroundColor: colors.accentSurface,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  leaderboardRank: {
    width: 32,
    color: colors.textMuted,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.body,
  },
  leaderboardInfo: {
    flex: 1,
  },
  leaderboardName: {
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
  leaderboardStats: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
  },
  leaderboardPoints: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.body,
  },
});
