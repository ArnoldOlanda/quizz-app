import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMyGames } from '@/services/answer.service';
import type { PlayerGameSummary } from '@/types';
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

/** "1 dic" from an ISO date, or an empty string when the game has none. */
function formatDate(iso: string | null): string {
  if (!iso) {
    return '';
  }

  return new Date(iso).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
  });
}

function GameRow({ game }: { game: PlayerGameSummary }) {
  const date = formatDate(game.endedAt);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${game.quizName}, puesto ${game.rank} de ${game.totalPlayers}`}
      onPress={() => {
        router.push({
          pathname: '/(app)/game/history/[gameId]',
          params: { gameId: game.gameId },
        });
      }}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowInfo}>
        <Text style={styles.rowTitle}>{game.quizName}</Text>

        <View style={styles.metaLine}>
          <Ionicons
            testID={`history-${game.gameId}-rank-icon`}
            name="trophy-outline"
            size={16}
            color={colors.textMuted}
          />
          <Text style={styles.rowMeta}>
            {`Puesto ${game.rank} de ${game.totalPlayers}`}
          </Text>
        </View>

        <View style={styles.metaLine}>
          <Ionicons
            testID={`history-${game.gameId}-hits-icon`}
            name="checkmark-circle-outline"
            size={16}
            color={colors.textMuted}
          />
          <Text style={styles.rowMeta}>
            {`${game.correctAnswers} de ${game.totalQuestions} correctas`}
          </Text>
        </View>

        {date ? (
          <View style={styles.metaLine}>
            <Ionicons
              testID={`history-${game.gameId}-date-icon`}
              name="calendar-outline"
              size={16}
              color={colors.textMuted}
            />
            <Text style={styles.rowMeta}>{date}</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.rowPoints}>{`${game.points} pts`}</Text>

      <Ionicons
        testID={`history-${game.gameId}-open-icon`}
        name="chevron-forward"
        size={20}
        color={colors.textMuted}
      />
    </Pressable>
  );
}

/*
 * The player's personal history: one quiet row per finished game, newest
 * first. A row opens that game's results.
 */
export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const {
    data,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useMyGames();

  const games = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <View style={styles.root}>
      <ScreenHeader
        title="Historial"
        action={
          <BackArrowButton
            onPress={() => {
              router.back();
            }}
          />
        }
      />

      {isLoading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.text} />
          <Text style={styles.stateText}>Cargando tu historial...</Text>
        </View>
      ) : isError || !data ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>No pudimos cargar tu historial.</Text>
          <AppButton
            label="Reintentar"
            variant="secondary"
            size="small"
            onPress={() => {
              void refetch();
            }}
          />
        </View>
      ) : games.length === 0 ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>Todavía no jugaste ninguna partida.</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: spacing.lg + insets.bottom },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {games.map((game) => (
            <GameRow key={game.gameId} game={game} />
          ))}

          {hasNextPage ? (
            <AppButton
              label="Ver más"
              variant="secondary"
              fullWidth
              loading={isFetchingNextPage}
              onPress={() => {
                void fetchNextPage();
              }}
            />
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    gap: spacing.sm,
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
  row: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 48,
    padding: spacing.md,
  },
  rowPressed: {
    opacity: 0.8,
  },
  metaLine: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
  },
  rowInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  rowTitle: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontSize: fontSizes.heading,
    fontWeight: fontWeights.semibold,
  },
  rowMeta: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
  },
  rowPoints: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontSize: fontSizes.heading,
    fontWeight: fontWeights.semibold,
  },
});

