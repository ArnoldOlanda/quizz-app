import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGameStore } from '@/stores/game.store';
import { useRoomStore } from '@/stores/room.store';
import { useAuthStore } from '@/stores/auth.store';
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
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.canvas,
  },
});
