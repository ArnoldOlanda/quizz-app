import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore } from '@/stores/auth.store';
import { useGameResults } from '@/services/answer.service';
import type { AnswerDetail } from '@/types';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';
import { AppButton } from '@/components/ui/app-button';
import { BackArrowButton } from '@/components/ui/back-arrow-button';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Surface } from '@/components/ui/surface';

/**
 * The verdict of one answer: a written sentence on a tinted surface, with a
 * check when it was right. A wrong answer also names the correct option.
 */
function Verdict({ answer }: { answer: AnswerDetail }) {
  const tone = answer.isCorrect ? 'success' : 'danger';
  const surface = answer.isCorrect ? colors.successSurface : colors.dangerSurface;
  const ink = answer.isCorrect ? colors.success : colors.danger;

  return (
    <View
      testID={`answer-verdict-${answer.questionId}`}
      accessibilityLabel={
        answer.isCorrect
          ? 'Correcta'
          : `Incorrecta. Respuesta correcta: ${answer.correctAnswer}`
      }
      style={[styles.verdict, { backgroundColor: surface, borderColor: ink }]}
    >
      <Ionicons
        testID={`answer-verdict-${answer.questionId}-${tone === 'success' ? 'check' : 'cross'}`}
        name={answer.isCorrect ? 'checkmark-circle-outline' : 'close-circle-outline'}
        size={18}
        color={ink}
      />
      <View style={styles.verdictText}>
        <Text style={[styles.verdictTitle, { color: ink }]}>
          {answer.isCorrect ? 'Correcta' : 'Incorrecta'}
        </Text>
        {answer.isCorrect ? null : (
          <Text style={[styles.verdictDetail, { color: ink }]}>
            {`Respuesta correcta: ${answer.correctAnswer}`}
          </Text>
        )}
      </View>
    </View>
  );
}

/*
 * The results of a finished game, read back from the server: the final
 * ranking and the player's own answers, each with its written verdict.
 */
export default function GameDetailScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();
  const { data, isLoading, isError, refetch } = useGameResults(gameId ?? null);

  const back = (
    <BackArrowButton
      onPress={() => {
        router.back();
      }}
    />
  );

  if (isLoading) {
    return (
      <View style={styles.root}>
        <ScreenHeader title="Partida" action={back} />
        <View style={styles.state}>
          <ActivityIndicator color={colors.text} />
          <Text style={styles.stateText}>Cargando la partida...</Text>
        </View>
      </View>
    );
  }

  if (isError || !data) {
    return (
      <View style={styles.root}>
        <ScreenHeader title="Partida" action={back} />
        <View style={styles.state}>
          <Text style={styles.stateText}>No pudimos cargar la partida.</Text>
          <AppButton
            label="Reintentar"
            variant="secondary"
            size="small"
            onPress={() => {
              void refetch();
            }}
          />
        </View>
      </View>
    );
  }

  const ranking = [...data.players].sort((a, b) => a.rank - b.rank);
  const mine = data.players.find((p) => p.playerId === user?.id);

  return (
    <View style={styles.root}>
      <ScreenHeader title={data.quizName} action={back} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: spacing.lg + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Surface style={styles.block}>
          <Text style={styles.blockTitle}>Ranking</Text>

          {ranking.map((player) => (
            <View
              key={player.playerId}
              style={[styles.row, player.playerId === user?.id && styles.rowMe]}
            >
              <Text style={styles.rowRank}>{`#${player.rank}`}</Text>
              <Text style={styles.rowName}>
                {player.playerId === user?.id
                  ? `${player.playerName} (tú)`
                  : player.playerName}
              </Text>
              <Text style={styles.rowPoints}>{String(player.totalPoints)}</Text>
            </View>
          ))}
        </Surface>

        {mine && mine.answers.length > 0 ? (
          <Surface style={styles.block}>
            <Text style={styles.blockTitle}>Tus respuestas</Text>

            {mine.answers.map((answer) => (
              <View key={answer.questionId} style={styles.answer}>
                <Text style={styles.answerQuestion}>{answer.questionText}</Text>
                <Verdict answer={answer} />
              </View>
            ))}
          </Surface>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    gap: spacing.lg,
    padding: spacing.lg,
  },
  state: {
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  stateText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
  },
  block: {
    gap: spacing.md,
  },
  blockTitle: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontSize: fontSizes.heading,
    fontWeight: fontWeights.semibold,
  },
  row: {
    alignItems: 'center',
    borderRadius: radii.md,
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  rowMe: {
    backgroundColor: colors.surface,
  },
  rowRank: {
    color: colors.textMuted,
    fontFamily: fontFamilies.semibold,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
    minWidth: 32,
  },
  rowName: {
    color: colors.text,
    flex: 1,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
  },
  rowPoints: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
  },
  answer: {
    gap: spacing.xs,
  },
  answerQuestion: {
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
  },
  verdict: {
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
  },
  verdictText: {
    flex: 1,
    gap: spacing.xs,
  },
  verdictTitle: {
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.medium,
  },
  verdictDetail: {
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
  },
});
