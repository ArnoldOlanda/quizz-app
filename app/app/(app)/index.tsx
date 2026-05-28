import { Link } from 'expo-router';
import { Pressable, View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { useQuizzes, useDeleteQuiz } from '@/hooks/use-quiz';
import { Difficulty, type Quiz } from '@/types';
import { useAuthStore } from '@/stores/auth.store';

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  [Difficulty.EASY]: 'Fácil',
  [Difficulty.MEDIUM]: 'Media',
  [Difficulty.HARD]: 'Difícil',
};

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  [Difficulty.EASY]: '#10b981',
  [Difficulty.MEDIUM]: '#f59e0b',
  [Difficulty.HARD]: '#ef4444',
};

export default function HomeScreen() {
  const { data: quizzes, isLoading, refetch, isRefetching } = useQuizzes();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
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
        <View>
          <Text style={styles.greeting}>Hola, {user?.name}</Text>
          <Text style={styles.title}>Quizzes disponibles</Text>
        </View>
        <View style={styles.headerActions}>
          <Link href="/(app)/quiz/create" asChild>
            <Pressable style={styles.createButton}>
              <Text style={styles.createButtonText}>+ Crear</Text>
            </Pressable>
          </Link>
          <Pressable onPress={logout} style={styles.logoutButton}>
            <Text style={styles.logoutButtonText}>Salir</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.multiplayerSection}>
        <Link href="/(app)/room/create" asChild>
          <Pressable style={styles.roomButton}>
            <Text style={styles.roomButtonIcon}>🎮</Text>
            <View>
              <Text style={styles.roomButtonText}>Crear sala</Text>
              <Text style={styles.roomButtonSubtext}>Jugá con amigos</Text>
            </View>
          </Pressable>
        </Link>
        <Link href="/(app)/room/join" asChild>
          <Pressable style={[styles.roomButton, styles.roomButtonSecondary]}>
            <Text style={styles.roomButtonIcon}>🔗</Text>
            <View>
              <Text style={[styles.roomButtonText, styles.roomButtonTextSecondary]}>Unirse</Text>
              <Text style={styles.roomButtonSubtext}>Con código</Text>
            </View>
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
    backgroundColor: '#f5f5f5',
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
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  greeting: {
    fontSize: 14,
    color: '#666',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111',
    marginTop: 4,
  },
  headerActions: {
    gap: 8,
  },
  createButton: {
    backgroundColor: '#0a7ea4',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  logoutButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  logoutButtonText: {
    color: '#666',
    fontSize: 12,
  },
  multiplayerSection: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  roomButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  roomButtonSecondary: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#10b981',
  },
  roomButtonIcon: {
    fontSize: 24,
  },
  roomButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  roomButtonTextSecondary: {
    color: '#10b981',
  },
  roomButtonSubtext: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 2,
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
    color: '#666',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#fff',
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
    color: '#111',
    flex: 1,
    marginRight: 8,
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    color: '#fff',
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
    color: '#888',
  },
  cardActions: {
    flexDirection: 'row',
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 10,
    gap: 12,
    justifyContent: 'center',
  },
  editButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#0a7ea4',
  },
  editButtonText: {
    color: '#0a7ea4',
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '600',
  },
  deleteButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 13,
    textAlign: 'center',
  },
});
