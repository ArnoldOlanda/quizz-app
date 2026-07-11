import { Link } from 'expo-router';
import { Pressable, View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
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

export default function QuizzesScreen() {
  const { data: quizzes, isLoading, refetch, isRefetching } = useQuizzes();
  const deleteQuiz = useDeleteQuiz();

  const handleDelete = (id: string) => {
    deleteQuiz.mutate(id);
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Quizzes</Text>
        <Link href="/(app)/quiz/create" asChild>
          <Pressable style={styles.createButton}>
            <Text style={styles.createButtonText}>+ Crear</Text>
          </Pressable>
        </Link>
      </View>

      <FlatList
        data={quizzes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No hay quizzes todavía</Text>
            <Text style={styles.emptySubtext}>Creá el primero</Text>
          </View>
        }
        renderItem={({ item }) => (
          <QuizCard quiz={item} onDelete={handleDelete} />
        )}
      />
    </View>
  );
}

function QuizCard({ quiz, onDelete }: { quiz: Quiz; onDelete: (id: string) => void }) {
  return (
    <Link href={`/(app)/quiz/${quiz.id}`} asChild>
      <Pressable style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardName}>{quiz.name}</Text>
          <View style={[styles.difficultyBadge, { backgroundColor: DIFFICULTY_COLORS[quiz.difficulty] }]}>
            <Text style={styles.difficultyText}>{DIFFICULTY_LABELS[quiz.difficulty]}</Text>
          </View>
        </View>

        <View style={styles.cardMeta}>
          <Text style={styles.cardMetaText}>{quiz.questions?.length ?? 0} preguntas</Text>
          {quiz.category && <Text style={styles.cardMetaText}>· {quiz.category.name}</Text>}
        </View>

        <View style={styles.cardActions}>
          <Link href={`/(app)/quiz/edit/${quiz.id}`} asChild>
            <Pressable style={styles.editButton}>
              <Text style={styles.editButtonText}>Editar</Text>
            </Pressable>
          </Link>
          <Pressable
            onPress={() => onDelete(quiz.id)}
            style={styles.deleteButton}
          >
            <Text style={styles.deleteButtonText}>Eliminar</Text>
          </Pressable>
        </View>
      </Pressable>
    </Link>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
  },
  createButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  createButtonText: {
    color: Colors.onPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 18,
    color: Colors.textMuted,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
  },
  card: {
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardName: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    color: Colors.onPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  cardMeta: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 4,
  },
  cardMetaText: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  cardActions: {
    flexDirection: 'row',
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    gap: 4,
    justifyContent: 'flex-end',
  },
  editButton: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  editButtonText: {
    color: Colors.primary,
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '600',
  },
  deleteButton: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.danger,
  },
  deleteButtonText: {
    color: Colors.danger,
    fontSize: 13,
    textAlign: 'center',
  },
});