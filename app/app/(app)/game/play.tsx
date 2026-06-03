import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Animated } from 'react-native';
import { router } from 'expo-router';
import { useSocket } from '@/hooks/use-socket';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { useGameStore, type GamePhase } from '@/stores/game.store';
import { AnswerOption, type QuestionStartedEvent, type QuestionEndedEvent, type LeaderboardUpdateEvent, type GameEndedEvent } from '@/types';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
const OPTION_COLORS = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981'];

const TIMER_GREEN = '#10b981';
const TIMER_YELLOW = '#f59e0b';
const TIMER_RED = '#ef4444';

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
  const isCorrect = useGameStore((s) => s.isCorrect);
  const correctAnswer = useGameStore((s) => s.correctAnswer);
  const leaderboard = useGameStore((s) => s.leaderboard);
  const finalStats = useGameStore((s) => s.finalStats);

  const { on, emit } = useSocket();
  const [questionStartTime, setQuestionStartTime] = useState<number>(0);
  const [timerScale] = useState(new Animated.Value(1));

  useEffect(() => {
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
      useGameStore.getState().submitAnswer(
        useGameStore.getState().myAnswer || '',
        useGameStore.getState().myAnswer === data.correctAnswer,
        data.correctAnswer
      );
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
  }, [room, gameId, on]);

  const handleAnswer = async (option: AnswerOption) => {
    if (!gameId || !currentQuestion || !user || myAnswer) return;

    const timeElapsed = (Date.now() - questionStartTime) / 1000;

    useGameStore.getState().submitAnswer(option, false, '');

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
        return [styles.option, { backgroundColor: '#d1fae5', borderColor: '#10b981' }];
      }
      if (option === myAnswer && option !== correctAnswer) {
        return [styles.option, { backgroundColor: '#fee2e2', borderColor: '#ef4444' }];
      }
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
                disabled={!!myAnswer}
              >
                <View style={getOptionLabelStyle(index)}>
                  <Text style={styles.optionLabelText}>{OPTION_LABELS[index]}</Text>
                </View>
                <Text style={styles.optionText}>{text}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {phase === 'answer-feedback' && (
        <View style={styles.content}>
          <View style={styles.feedbackContainer}>
            {isCorrect ? (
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
            {leaderboard.slice(0, 5).map((entry, index) => (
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
    backgroundColor: '#fff',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  waitingText: {
    fontSize: 18,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#111',
  },
  progressContainer: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  progressText: {
    color: '#fff',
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
    color: '#fff',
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
    backgroundColor: '#f9f9f9',
    padding: 24,
    borderRadius: 16,
    marginBottom: 24,
  },
  questionText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111',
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
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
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
    color: '#10b981',
  },
  feedbackTextIncorrect: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ef4444',
  },
  correctAnswerText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  leaderboardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111',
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
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
  },
  leaderboardItemMe: {
    backgroundColor: '#e0f2fe',
    borderWidth: 2,
    borderColor: '#0a7ea4',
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
    color: '#333',
  },
  leaderboardStats: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
});
