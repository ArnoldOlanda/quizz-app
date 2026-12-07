import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuizzes, useDeleteQuiz } from '@/hooks/use-quiz';
import { useQuizSheetStore } from '@/stores/quiz-sheet.store';
import { Difficulty, type Quiz } from '@/types';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';
import { AppButton } from '@/components/ui/app-button';
import { DIFFICULTY_LABELS } from '@/components/ui/difficulty-tag';
import { EmptyState } from '@/components/ui/empty-state';
import { QuizRow } from '@/components/ui/quiz-row';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Surface } from '@/components/ui/surface';

type DifficultyFilter = Difficulty | 'all';

const FILTERS: { value: DifficultyFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: Difficulty.EASY, label: DIFFICULTY_LABELS[Difficulty.EASY] },
  { value: Difficulty.MEDIUM, label: DIFFICULTY_LABELS[Difficulty.MEDIUM] },
  { value: Difficulty.HARD, label: DIFFICULTY_LABELS[Difficulty.HARD] },
];

/**
 * Library tab of the "Mesa de ronda" direction.
 *
 * The screen is quiet: a compact header on the app ground with the real
 * count, a written filter control, flat quiz rows separated by hairlines and
 * a raised action panel that carries the two quiz actions. No hero slab, no
 * pill badges, no resting shadow and no amber — the accent belongs to the
 * live round.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */
export default function QuizzesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: quizzes, isLoading, refetch, isRefetching } = useQuizzes();
  const deleteQuiz = useDeleteQuiz();

  const [filter, setFilter] = useState<DifficultyFilter>('all');
  const [openQuizId, setOpenQuizId] = useState<string | null>(null);

  const openDetailsSheet = useQuizSheetStore((state) => state.openCreate);
  const openEditSheet = useQuizSheetStore((state) => state.openEdit);

  const filteredQuizzes = useMemo(() => {
    if (!quizzes) return [];
    if (filter === 'all') return quizzes;
    return quizzes.filter((q) => q.difficulty === filter);
  }, [quizzes, filter]);

  const hasQuizzes = (quizzes?.length ?? 0) > 0;

  const subtitle = quizzes?.length
    ? `${quizzes.length} ${quizzes.length === 1 ? 'quiz' : 'quizzes'} en tu biblioteca`
    : 'Tu biblioteca de juegos';

  const toggleMenu = (id: string) => {
    setOpenQuizId((prev) => (prev === id ? null : id));
  };

  const handleEdit = (quiz: Quiz) => {
    setOpenQuizId(null);
    openEditSheet(quiz.id);
  };

  const handleDelete = (quiz: Quiz) => {
    setOpenQuizId(null);
    Alert.alert('Eliminar quiz', `¿Seguro que quieres eliminar "${quiz.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => deleteQuiz.mutate(quiz.id),
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        testID="quizzes-header"
        title="Mis quizzes"
        subtitle={subtitle}
        action={
          <AppButton
            label="Crear quiz"
            icon="add"
            variant="secondary"
            size="small"
            onPress={openDetailsSheet}
          />
        }
      />

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.textMuted} />
        </View>
      ) : (
        <FlatList
          data={filteredQuizzes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + spacing.xxl },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.textMuted}
            />
          }
          ListHeaderComponent={
            <View style={styles.filters}>
              {FILTERS.map((f) => {
                const active = filter === f.value;

                return (
                  <Pressable
                    key={f.value}
                    accessibilityRole="button"
                    accessibilityLabel={f.label}
                    accessibilityState={{ selected: active }}
                    onPress={() => setFilter(f.value)}
                    style={styles.filter}
                  >
                    <Text
                      style={[
                        styles.filterLabel,
                        active ? styles.filterLabelActive : null,
                      ]}
                    >
                      {f.label}
                    </Text>

                    {active ? <View style={styles.filterMarker} /> : null}
                  </Pressable>
                );
              })}
            </View>
          }
          ListEmptyComponent={
            hasQuizzes ? (
              <EmptyState
                title="Nada en este filtro"
                description="Prueba con otra dificultad."
              />
            ) : (
              <EmptyState
                title="Tu biblioteca está vacía"
                description='Toca "Crear quiz" para crear tu primer quiz.'
                action={
                  <AppButton
                    label="Crear mi primer quiz"
                    icon="add"
                    onPress={openDetailsSheet}
                  />
                }
              />
            )
          }
          renderItem={({ item }) => (
            <View style={styles.item}>
              <QuizRow
                quiz={item}
                onPress={() => router.push(`/(app)/quiz/${item.id}`)}
                onTrailingPress={() => toggleMenu(item.id)}
                trailingActionLabel={`Más opciones de ${item.name}`}
              />

              {openQuizId === item.id ? (
                <Surface tone="raised" style={styles.menu}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Editar"
                    onPress={() => handleEdit(item)}
                    style={styles.menuItem}
                  >
                    <Text style={styles.menuItemLabel}>Editar</Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Eliminar"
                    onPress={() => handleDelete(item)}
                    style={styles.menuItem}
                  >
                    <Text style={[styles.menuItemLabel, styles.menuItemDanger]}>
                      Eliminar
                    </Text>
                  </Pressable>
                </Surface>
              ) : null}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  item: {
    marginBottom: spacing.md,
  },
  filters: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingBottom: spacing.md,
  },
  filter: {
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    justifyContent: 'center',
  },
  filterLabel: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
  filterLabelActive: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
  },
  filterMarker: {
    height: 2,
    width: '100%',
    backgroundColor: colors.text,
  },
  menu: {
    marginTop: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  menuItem: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  menuItemLabel: {
    color: colors.text,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
  menuItemDanger: {
    color: colors.danger,
  },
});
