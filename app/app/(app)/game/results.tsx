import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGameStore } from '@/stores/game.store';
import { useRoomStore } from '@/stores/room.store';
import { useAuthStore } from '@/stores/auth.store';
import { useGameResults } from '@/services/answer.service';
import type { AnswerDetail, GameQuestion } from '@/types';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';
import { AppButton } from '@/components/ui/app-button';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Surface } from '@/components/ui/surface';

/** Text of an option, addressed by its letter. */
function optionText(question: GameQuestion | undefined, letter: string): string {
  switch (letter) {
    case 'A':
      return question?.optionA ?? '';
    case 'B':
      return question?.optionB ?? '';
    case 'C':
      return question?.optionC ?? '';
    case 'D':
      return question?.optionD ?? '';
    default:
      return '';
  }
}

/** "B — Roma", or just the letter when the option text is unknown. */
function describeOption(question: GameQuestion | undefined, letter: string): string {
  const text = optionText(question, letter);
  return text ? `${letter} — ${text}` : letter;
}

interface ReviewRow {
  key: string;
  questionText: string;
  question: GameQuestion | undefined;
  answer: AnswerDetail | undefined;
}

/**
 * One row per question of the game, in the order it was played. A question
 * the player never answered still gets its row. Answers of questions this
 * device never received are appended after them.
 */
function buildReviewRows(
  questions: GameQuestion[],
  answers: AnswerDetail[]
): ReviewRow[] {
  const rows: ReviewRow[] = questions.map((question) => ({
    key: question.id,
    questionText: question.question,
    question,
    answer: answers.find((a) => a.questionId === question.id),
  }));

  for (const answer of answers) {
    if (!questions.some((q) => q.id === answer.questionId)) {
      rows.push({
        key: answer.questionId,
        questionText: answer.questionText,
        question: undefined,
        answer,
      });
    }
  }

  return rows;
}

/*
 * The final results of the "Mesa de ronda" direction.
 *
 * The round is over, so the screen stops shouting: the winner is written
 * out, the player finds their own figures, the ranking settles with written
 * positions, and the amber accent marks only the player's own row. No hero
 * slab, no crown, no medals, no emoji.
 */
export default function ResultsScreen() {
  const user = useAuthStore((s) => s.user);
  const leaderboard = useGameStore((s) => s.leaderboard);
  const finalStats = useGameStore((s) => s.finalStats);
  const gameQuestions = useGameStore((s) => s.gameQuestions);
  const gameId = useGameStore((s) => s.gameId);
  const [reviewOpen, setReviewOpen] = useState(false);
  const { clearRoom } = useRoomStore();
  const { reset } = useGameStore();
  const insets = useSafeAreaInsets();

  const handleBackHome = () => {
    clearRoom();
    reset();
    router.replace('/(app)');
  };

  const sortedLeaderboard = [...leaderboard].sort(
    (a, b) => a.rank - b.rank || b.points - a.points
  );
  const winner = sortedLeaderboard[0];
  const myEntry = sortedLeaderboard.find((e) => e.playerId === user?.id);
  const myRank = myEntry?.rank;

  return (
    <View testID="results-root" style={styles.root}>
      <ScreenHeader testID="results-header" title="¡Partida terminada!" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {winner ? (
          <Surface tone="raised" testID="results-winner" style={styles.winner}>
            <Text style={styles.winnerLabel}>Ganó la ronda</Text>
            <Text testID="results-winner-name" style={styles.winnerName}>
              {winner.playerName}
            </Text>
            <Text style={styles.winnerPoints}>{winner.points} pts</Text>
          </Surface>
        ) : null}

        {myEntry ? (
          <Surface testID="results-my-result" style={styles.block}>
            <Text style={styles.blockTitle}>Tu resultado</Text>

            <View style={styles.figures}>
              <View style={styles.figure}>
                <Text style={styles.figureValue}>#{myRank}</Text>
                <Text style={styles.figureLabel}>Posición</Text>
              </View>

              <View style={styles.figure}>
                <Text style={styles.figureValue}>{myEntry.points}</Text>
                <Text style={styles.figureLabel}>Puntos</Text>
              </View>

              <View style={styles.figure}>
                <Text style={styles.figureValue}>{myEntry.correctAnswers}</Text>
                <Text style={styles.figureLabel}>Correctas</Text>
              </View>
            </View>
          </Surface>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ranking final</Text>

          <View style={styles.rows}>
            {sortedLeaderboard.map((entry, index) => (
              <View
                key={entry.playerId}
                testID={`results-row-${entry.playerId}`}
                style={[
                  styles.row,
                  entry.playerId === user?.id && styles.rowMe,
                ]}
              >
                <Text style={styles.rowRank}>{`#${index + 1}`}</Text>

                <View style={styles.rowInfo}>
                  <Text style={styles.rowName}>
                    {entry.playerName}
                    {entry.playerId === user?.id && ' (vos)'}
                  </Text>
                  <Text style={styles.rowStats}>
                    {entry.correctAnswers} correctas
                  </Text>
                </View>

                <Text style={styles.rowPoints}>{entry.points}</Text>
              </View>
            ))}
          </View>
        </View>

        {finalStats ? (
          <Surface testID="results-stats" style={styles.block}>
            <Text style={styles.blockTitle}>Estadísticas</Text>

            <View style={styles.figures}>
              <View style={styles.figure}>
                <Text style={styles.figureValue}>
                  {finalStats.totalQuestions}
                </Text>
                <Text style={styles.figureLabel}>Preguntas</Text>
              </View>

              <View style={styles.figure}>
                <Text style={styles.figureValue}>
                  {finalStats.averageScore}
                </Text>
                <Text style={styles.figureLabel}>Promedio</Text>
              </View>
            </View>
          </Surface>
        ) : null}

        <View style={styles.section}>
          <Pressable
            testID="results-review-toggle"
            accessibilityRole="button"
            accessibilityLabel="Ver mis respuestas"
            accessibilityState={{ expanded: reviewOpen }}
            onPress={() => setReviewOpen((open) => !open)}
            style={styles.reviewToggle}
          >
            <Text style={styles.sectionTitle}>Ver mis respuestas</Text>
            <Text style={styles.reviewToggleState}>
              {reviewOpen ? 'Ocultar' : 'Mostrar'}
            </Text>
          </Pressable>

          {reviewOpen ? (
            <ReviewList
              gameId={gameId}
              userId={user?.id}
              questions={gameQuestions}
            />
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <AppButton
          label="Volver al inicio"
          onPress={handleBackHome}
          variant="primary"
          fullWidth
        />
      </View>
    </View>
  );
}

interface ReviewListProps {
  gameId: string | null;
  userId: string | undefined;
  questions: GameQuestion[];
}

/**
 * The player's own answers, fetched when the review opens. Correctness is
 * written out for every question; nothing relies on color alone.
 */
function ReviewList({ gameId, userId, questions }: ReviewListProps) {
  const { data, isLoading, isError, refetch } = useGameResults(gameId);

  if (isLoading) {
    return (
      <View testID="results-review-loading" style={styles.reviewState}>
        <ActivityIndicator color={colors.text} />
        <Text style={styles.reviewStateText}>Cargando tus respuestas...</Text>
      </View>
    );
  }

  if (isError || !data) {
    return (
      <View testID="results-review-error" style={styles.reviewState}>
        <Text style={styles.reviewStateText}>No pudimos cargar tus respuestas.</Text>
        <AppButton
          label="Reintentar"
          onPress={() => {
            void refetch();
          }}
          variant="secondary"
          size="small"
        />
      </View>
    );
  }

  const mine = data.players.find((p) => p.playerId === userId);
  const rows = buildReviewRows(questions, mine?.answers ?? []);

  return (
    <View testID="results-review-list" style={styles.reviewRows}>
      {rows.map((row, index) => {
        const answer = row.answer;

        return (
          <View
            key={row.key}
            testID={`results-review-${index}`}
            style={styles.reviewRow}
          >
            <View style={styles.reviewHeader}>
              <Text style={styles.reviewIndex}>{`Pregunta ${index + 1}`}</Text>

              <Text
                style={
                  !answer
                    ? styles.reviewNoAnswer
                    : answer.isCorrect
                      ? styles.reviewCorrect
                      : styles.reviewIncorrect
                }
              >
                {!answer ? 'Sin respuesta' : answer.isCorrect ? 'Correcta' : 'Incorrecta'}
              </Text>
            </View>

            <Text style={styles.reviewQuestion}>{row.questionText}</Text>

            {answer ? (
              <Text style={styles.reviewPick}>
                {`Tu respuesta: ${describeOption(row.question, answer.playerAnswer)}`}
              </Text>
            ) : null}

            {answer ? (
              <Text style={styles.reviewAnswer}>
                {`Correcta: ${describeOption(row.question, answer.correctAnswer)}`}
              </Text>
            ) : null}

            {answer ? (
              <Text style={styles.reviewPoints}>{`${answer.pointsEarned} pts`}</Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  winner: {
    gap: spacing.xs,
    alignItems: 'center',
  },
  winnerLabel: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
  winnerName: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.display,
  },
  winnerPoints: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.heading,
  },
  block: {
    gap: spacing.md,
  },
  blockTitle: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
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
  rows: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  rowMe: {
    backgroundColor: colors.accentSurface,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  rowRank: {
    width: 32,
    color: colors.textMuted,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.body,
  },
  rowInfo: {
    flex: 1,
  },
  rowName: {
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
  rowStats: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
  },
  rowPoints: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.body,
  },
  reviewToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 48,
  },
  reviewToggleState: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
  reviewState: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  reviewStateText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
    textAlign: 'center',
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
  reviewNoAnswer: {
    color: colors.textMuted,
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
    color: colors.text,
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
  reviewPoints: {
    color: colors.textSubtle,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.canvas,
  },
});
