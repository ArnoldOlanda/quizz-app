import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { playSoundEffect, useBackgroundMusic } from '@/hooks/use-audio';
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

/** The countdown starts ticking when this many seconds are left. */
const LAST_SECONDS = 5;

/** Seconds elapsed since `startMs`; read in the answer handler, never while rendering. */
function secondsSince(startMs: number): number {
  return (Date.now() - startMs) / 1000;
}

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
  const questionClosed = useGameStore((s) => s.questionClosed);
  const positions = useGameStore((s) => s.positions);

  const insets = useSafeAreaInsets();
  const { on, emit } = useSocket();
  const isFocused = useIsFocused();
  useBackgroundMusic('question');
  // Only read when answering, never rendered: a ref keeps render pure.
  const questionStartTime = useRef<number>(0);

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
      questionStartTime.current = Date.now();
      playSoundEffect('questionStart');
    });

    const unsubTimerUpdate = on('timer-update', (data: { timeRemaining: number }) => {
      useGameStore.getState().updateTimer(data.timeRemaining);
      // A tick for the last seconds, only for who is still deciding.
      if (
        data.timeRemaining > 0 &&
        data.timeRemaining <= LAST_SECONDS &&
        !useGameStore.getState().answerSubmitted
      ) {
        playSoundEffect('tick');
      }
    });

    // The question only closes the input: correctness is shown at the end.
    const unsubQuestionEnded = on('question-ended', (_data: QuestionEndedEvent) => {
      useGameStore.getState().closeQuestion();
    });

    const unsubLeaderboard = on('leaderboard-update', (data: LeaderboardUpdateEvent) => {
      useGameStore.getState().setPositions(data.leaderboard);
    });

    const unsubGameEnded = on('game-ended', (data: GameEndedEvent) => {
      useGameStore.getState().endGame(data.statistics);
      playSoundEffect('gameEnd');
      useGameStore.getState().setFinalLeaderboard(data.finalLeaderboard);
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
    if (!gameId || !currentQuestion || !user || answerSubmitted || questionClosed) {
      return;
    }

    const timeElapsed = secondsSince(questionStartTime.current);

    useGameStore.getState().submitAnswer(option);
    playSoundEffect('answerLocked');

    try {
      await emit('submit-answer', {
        gameId,
        questionId: currentQuestion.id,
        selectedOption: option,
        timeElapsed: Math.floor(timeElapsed),
      });
    } catch (error) {
      console.error('Error submitting answer:', error);
    }
  };

  /**
   * The state of one option. Options stay identical until the player picks
   * one; the pick is marked as the player's own live choice and nothing says
   * whether it was right until the final results.
   */
  const getOptionState = (option: AnswerOptionValue): AnswerOptionState => {
    if (answerSubmitted) {
      return option === myAnswer ? 'selected' : 'disabled';
    }

    return questionClosed ? 'disabled' : 'idle';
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

            {answerSubmitted || questionClosed ? (
              <View
                testID="answer-submitted"
                style={[styles.notice, answerSubmitted && styles.noticeSent]}
              >
                {answerSubmitted ? (
                  <Ionicons
                    testID="answer-submitted-check"
                    name="checkmark-circle-outline"
                    size={18}
                    color={colors.success}
                  />
                ) : null}
                <View style={styles.noticeText}>
                  <Text
                    style={[
                      styles.noticeTitle,
                      answerSubmitted && styles.noticeTitleSent,
                    ]}
                  >
                    {answerSubmitted ? 'Respuesta enviada' : 'Tiempo agotado'}
                  </Text>
                  {answerSubmitted && !questionClosed ? (
                    <Text style={styles.noticeHint}>
                      Esperando que los demás jugadores respondan
                    </Text>
                  ) : null}
                </View>
              </View>
            ) : null}
          </>
        )}

        {phase === 'leaderboard' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ranking</Text>

            <View style={styles.leaderboard}>
              {[...positions]
                .sort((a, b) => a.rank - b.rank)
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

                    <Text style={styles.leaderboardName}>
                      {entry.playerName}
                      {entry.playerId === user?.id && ' (tú)'}
                    </Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  noticeSent: {
    backgroundColor: colors.successSurface,
    borderColor: colors.success,
  },
  noticeTitle: {
    color: colors.text,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.body,
  },
  noticeTitleSent: {
    color: colors.success,
  },
  noticeText: {
    flex: 1,
    gap: spacing.xs,
  },
  noticeHint: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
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
  leaderboardName: {
    flex: 1,
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
});
