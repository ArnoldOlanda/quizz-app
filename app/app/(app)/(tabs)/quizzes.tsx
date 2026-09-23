import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

import { useQuizzes, useDeleteQuiz } from '@/hooks/use-quiz';
import { Difficulty, type Quiz } from '@/types';
import { Colors } from '@/constants/theme';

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

type DifficultyFilter = Difficulty | 'all';

const FILTERS: Array<{ value: DifficultyFilter; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: Difficulty.EASY, label: DIFFICULTY_LABELS[Difficulty.EASY] },
  { value: Difficulty.MEDIUM, label: DIFFICULTY_LABELS[Difficulty.MEDIUM] },
  { value: Difficulty.HARD, label: DIFFICULTY_LABELS[Difficulty.HARD] },
];

export default function QuizzesScreen() {
  const router = useRouter();
  const { data: quizzes, isLoading, refetch, isRefetching } = useQuizzes();
  const deleteQuiz = useDeleteQuiz();

  const [filter, setFilter] = useState<DifficultyFilter>('all');
  const [openCardId, setOpenCardId] = useState<string | null>(null);

  const filteredQuizzes = useMemo(() => {
    if (!quizzes) return [];
    if (filter === 'all') return quizzes;
    return quizzes.filter((q) => q.difficulty === filter);
  }, [quizzes, filter]);

  const toggleCard = (id: string) => {
    setOpenCardId((prev) => (prev === id ? null : id));
  };

  const handleEdit = (quiz: Quiz) => {
    setOpenCardId(null);
    router.push(`/(app)/quiz/edit/${quiz.id}`);
  };

  const handleDelete = (quiz: Quiz) => {
    setOpenCardId(null);
    Alert.alert('Eliminar quiz', `¿Seguro que querés eliminar "${quiz.name}"?`, [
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
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Mis quizzes</Text>
          <Text style={styles.subtitle}>
            {quizzes?.length
              ? `${quizzes.length} ${quizzes.length === 1 ? 'quiz' : 'quizzes'} en tu biblioteca`
              : 'Tu biblioteca de juegos'}
          </Text>
        </View>
        <Link href="/(app)/quiz/create" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Crear quiz"
            style={({ pressed }) => [
              styles.createButton,
              pressed && styles.createButtonPressed,
            ]}
          >
            <Ionicons name="add" size={26} color={Colors.onPrimary} />
          </Pressable>
        </Link>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredQuizzes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={Colors.primary}
            />
          }
          ListHeaderComponent={
            <View style={styles.filters}>
              {FILTERS.map((f) => {
                const active = filter === f.value;
                return (
                  <Pressable
                    key={f.value}
                    onPress={() => setFilter(f.value)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIconWrap}>
                <Ionicons
                  name={quizzes?.length ? 'search' : 'book-outline'}
                  size={28}
                  color={Colors.primary}
                />
              </View>
              <Text style={styles.emptyText}>
                {quizzes?.length
                  ? 'Nada en este filtro'
                  : 'Tu biblioteca está vacía'}
              </Text>
              <Text style={styles.emptySubtext}>
                {quizzes?.length
                  ? 'Probá con otra dificultad.'
                  : 'Tocá "+" para crear tu primer quiz.'}
              </Text>
              {!quizzes?.length && (
                <Pressable
                  style={styles.emptyCta}
                  onPress={() => router.push('/(app)/quiz/create')}
                >
                  <Ionicons name="add" size={18} color={Colors.onPrimary} />
                  <Text style={styles.emptyCtaText}>Crear quiz</Text>
                </Pressable>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <QuizCard
              quiz={item}
              isOpen={openCardId === item.id}
              onToggle={() => toggleCard(item.id)}
              onEdit={() => handleEdit(item)}
              onDelete={() => handleDelete(item)}
            />
          )}
        />
      )}
    </View>
  );
}

interface QuizCardProps {
  quiz: Quiz;
  isOpen: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function QuizCard({ quiz, isOpen, onToggle, onEdit, onDelete }: QuizCardProps) {
  const chipColor = DIFFICULTY_COLORS[quiz.difficulty];
  const questionCount = quiz.questions?.length ?? 0;

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(isOpen ? 1 : 0, { duration: 180 });
  }, [isOpen, progress]);

  const dropdownStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * -8 }],
  }));

  const kebabColor = isOpen ? Colors.text : Colors.textMuted;

  return (
    <View style={[styles.cardWrapper, isOpen && styles.cardWrapperOpen]}>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.difficultyChip, { backgroundColor: chipColor }]}>
            <Text style={styles.difficultyChipText}>
              {DIFFICULTY_LABELS[quiz.difficulty]}
            </Text>
          </View>
          <Pressable
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={isOpen ? 'Cerrar acciones' : 'Más acciones'}
            onPress={onToggle}
            style={({ pressed }) => [styles.kebab, pressed && styles.kebabPressed]}
          >
            <Ionicons
              name={isOpen ? 'close' : 'ellipsis-vertical'}
              size={18}
              color={kebabColor}
            />
          </Pressable>
        </View>

        <Link href={`/(app)/quiz/${quiz.id}`} asChild>
          <Pressable style={styles.body}>
            <Text style={styles.cardName} numberOfLines={2}>
              {quiz.name}
            </Text>
            <View style={styles.cardMeta}>
              <View style={styles.metaItem}>
                <Ionicons
                  name="help-circle-outline"
                  size={14}
                  color={Colors.textMuted}
                />
                <Text style={styles.metaText}>
                  {questionCount} {questionCount === 1 ? 'pregunta' : 'preguntas'}
                </Text>
              </View>
              {quiz.category ? (
                <View style={styles.metaItem}>
                  <Ionicons
                    name="pricetag-outline"
                    size={14}
                    color={Colors.textMuted}
                  />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {quiz.category.name}
                  </Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        </Link>
      </View>

      <Animated.View
        pointerEvents={isOpen ? 'auto' : 'none'}
        style={[styles.dropdown, dropdownStyle]}
      >
        <Pressable
          style={({ pressed }) => [
            styles.dropdownItem,
            pressed && styles.dropdownItemPressed,
          ]}
          onPress={onEdit}
        >
          <Ionicons name="create-outline" size={18} color={Colors.text} />
          <Text style={styles.dropdownText}>Editar</Text>
        </Pressable>
        <View style={styles.dropdownDivider} />
        <Pressable
          style={({ pressed }) => [
            styles.dropdownItem,
            pressed && styles.dropdownItemPressed,
          ]}
          onPress={onDelete}
        >
          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
          <Text style={[styles.dropdownText, styles.dropdownTextDanger]}>
            Eliminar
          </Text>
        </Pressable>
      </Animated.View>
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.onPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.onPrimary,
    opacity: 0.85,
    marginTop: 4,
  },
  createButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },

  filters: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  chipTextActive: {
    color: Colors.onPrimary,
  },

  list: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardWrapper: {
    position: 'relative',
    marginBottom: 12,
  },
  cardWrapperOpen: {
    zIndex: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  difficultyChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  difficultyChipText: {
    color: Colors.onPrimary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  kebab: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kebabPressed: {
    backgroundColor: Colors.surfaceMuted,
  },
  body: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 16,
  },
  cardName: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  cardMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 13,
    color: Colors.textMuted,
  },

  dropdown: {
    position: 'absolute',
    top: 50,
    right: 8,
    width: 180,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  dropdownItemPressed: {
    backgroundColor: Colors.surfaceMuted,
  },
  dropdownDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
    marginHorizontal: 10,
  },
  dropdownText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  dropdownTextDanger: {
    color: Colors.danger,
  },

  empty: {
    alignItems: 'center',
    paddingTop: 48,
    paddingHorizontal: 24,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 6,
    textAlign: 'center',
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    marginTop: 20,
  },
  emptyCtaText: {
    color: Colors.onPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
});
