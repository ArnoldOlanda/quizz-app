import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useSocket } from '@/hooks/use-socket';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { useGameStore } from '@/stores/game.store';
import { AnswerOption, type QuestionStartedEvent, type QuestionEndedEvent, type LeaderboardUpdateEvent, type GameEndedEvent } from '@/types';
import { Colors } from '@/constants/theme';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
const OPTION_COLORS = [Colors.danger, Colors.info, Colors.warning, Colors.success];

const TIMER_GREEN = Colors.success;
const TIMER_YELLOW = Colors.warning;
const TIMER_RED = Colors.danger;

const getTimerColor = (percent: number): string => {
  if (percent > 30) return TIMER_GREEN;
  if (percent > 5) return TIMER_YELLOW;
  return TIMER_RED;
};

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

  const handleAnswer = async (option: AnswerOption) => {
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

  const getOptionStyle = (option: AnswerOption, index: number) => {
    if (phase === 'answer-feedback' || phase === 'leaderboard') {
      if (option === correctAnswer) {
        return [styles.option, { backgroundColor: Colors.successBackground, borderColor: Colors.success }];
      }
      if (option === myAnswer && option !== correctAnswer) {
        return [styles.option, { backgroundColor: Colors.dangerBackground, borderColor: Colors.danger }];
      }
    }

    if (phase === 'question' && answerSubmitted && option === myAnswer) {
      return [styles.option, { backgroundColor: Colors.infoBackground, borderColor: Colors.info }];
    }

    return [styles.option, { backgroundColor: OPTION_COLORS[index] + '20', borderColor: OPTION_COLORS[index] }];
  };

  const getOptionLabelStyle = (index: number) => {
    return [styles.optionLabel, { backgroundColor: OPTION_COLORS[index] }];
  };

  if (!currentQuestion && phase === 'waiting') {
    return (
      <View style={styles.center}>
        <Text style={styles.waitingText}>Preparando pregunta...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>
            {currentQuestionIndex + 1} / {totalQuestions}
          </Text>
        </View>
        <View style={styles.timerBarContainer}>
          <View
            style={[
              styles.timerBarFill,
              {
                width: `${(timeRemaining / questionTimeLimit) * 100}%`,
                backgroundColor: getTimerColor(
                  (timeRemaining / questionTimeLimit) * 100
                ),
              },
            ]}
          />
        </View>
        <Text style={styles.timerText}>{timeRemaining}s</Text>
      </View>

      {phase === 'question' && currentQuestion && (
        <View style={styles.content}>
          <View style={styles.questionContainer}>
            <Text style={styles.questionText}>{currentQuestion.question}</Text>
          </View>

          <View style={styles.optionsContainer}>
            {[
              { option: AnswerOption.A, text: currentQuestion.optionA },
              { option: AnswerOption.B, text: currentQuestion.optionB },
              { option: AnswerOption.C, text: currentQuestion.optionC },
              { option: AnswerOption.D, text: currentQuestion.optionD },
            ].map(({ option, text }, index) => (
              <Pressable
                key={option}
                style={getOptionStyle(option, index)}
                onPress={() => handleAnswer(option)}
                disabled={answerSubmitted}
              >
                <View style={getOptionLabelStyle(index)}>
                  <Text style={styles.optionLabelText}>{OPTION_LABELS[index]}</Text>
                </View>
                <Text style={styles.optionText}>{text}</Text>
              </Pressable>
            ))}
          </View>

          {answerSubmitted && (
            <View style={styles.answerSubmittedBox}>
              <Text style={styles.answerSubmittedTitle}>Respuesta enviada</Text>
              <Text style={styles.answerSubmittedText}>
                Esperando a que termine el tiempo para mostrar el resultado.
              </Text>
            </View>
          )}
        </View>
      )}

      {phase === 'answer-feedback' && (
        <View style={styles.content}>
          <View style={styles.feedbackContainer}>
            {myAnswer === null ? (
              <>
                <Text style={styles.feedbackIcon}>⏱️</Text>
                <Text style={styles.feedbackTextTimeout}>Se acabó el tiempo</Text>
                <Text style={styles.correctAnswerText}>
                  La respuesta correcta era: {correctAnswer}
                </Text>
              </>
            ) : isCorrect ? (
              <>
                <Text style={styles.feedbackIcon}>✓</Text>
                <Text style={styles.feedbackTextCorrect}>¡Correcto!</Text>
              </>
            ) : (
              <>
                <Text style={styles.feedbackIcon}>✗</Text>
                <Text style={styles.feedbackTextIncorrect}>Incorrecto</Text>
                <Text style={styles.correctAnswerText}>
                  La respuesta correcta era: {correctAnswer}
                </Text>
              </>
            )}
          </View>
        </View>
      )}

      {phase === 'leaderboard' && (
        <View style={styles.content}>
          <Text style={styles.leaderboardTitle}>Ranking</Text>
          <View style={styles.leaderboardList}>
            {[...leaderboard]
              .sort((a, b) => a.rank - b.rank || b.points - a.points)
              .slice(0, 5)
              .map((entry, index) => (
                <View
                  key={entry.playerId}
                  style={[
                    styles.leaderboardItem,
                    entry.playerId === user?.id && styles.leaderboardItemMe,
                  ]}
                >
                  <Text style={styles.leaderboardRank}>
                    {entry.medal === 'gold' ? '🥇' : entry.medal === 'silver' ? '🥈' : entry.medal === 'bronze' ? '🥉' : `#${index + 1}`}
                  </Text>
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
    padding: 20,
  },
  waitingText: {
    fontSize: 18,
    color: Colors.textMuted,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: Colors.surfaceMuted,
  },
  progressContainer: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  progressText: {
    color: Colors.onPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  timerBarContainer: {
    flex: 1,
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 5,
    overflow: 'hidden',
    marginHorizontal: 12,
  },
  timerBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  timerText: {
    color: Colors.onPrimary,
    fontSize: 13,
    fontWeight: '600',
    minWidth: 32,
    textAlign: 'right',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  questionContainer: {
    backgroundColor: Colors.surface,
    padding: 24,
    borderRadius: 16,
    marginBottom: 24,
  },
  questionText: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  optionsContainer: {
    gap: 12,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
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
    fontWeight: 'bold',
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
  },
  answerSubmittedBox: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    backgroundColor: Colors.infoBackground,
    borderWidth: 1,
    borderColor: Colors.info,
  },
  answerSubmittedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.info,
    marginBottom: 4,
  },
  answerSubmittedText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  feedbackContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  feedbackIcon: {
    fontSize: 80,
    marginBottom: 16,
  },
  feedbackTextCorrect: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.success,
  },
  feedbackTextIncorrect: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.danger,
  },
  feedbackTextTimeout: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.warning,
  },
  correctAnswerText: {
    fontSize: 16,
    color: Colors.textMuted,
    marginTop: 12,
    textAlign: 'center',
  },
  leaderboardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  leaderboardList: {
    gap: 8,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: Colors.surface,
    borderRadius: 12,
  },
  leaderboardItemMe: {
    backgroundColor: Colors.infoBackground,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  leaderboardRank: {
    fontSize: 24,
    width: 40,
  },
  leaderboardInfo: {
    flex: 1,
  },
  leaderboardName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  leaderboardStats: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  leaderboardPoints: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
  },
});
