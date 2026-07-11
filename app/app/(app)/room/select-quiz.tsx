import { View, Text, StyleSheet, FlatList, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { useQuizzes } from '@/hooks/use-quiz';
import { useSocket } from '@/hooks/use-socket';
import { useRoomStore } from '@/stores/room.store';
import { Difficulty } from '@/types';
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

export default function SelectQuizScreen() {
  const { data: quizzes, isLoading } = useQuizzes();
  const room = useRoomStore((s) => s.room);
  const setSelectedQuiz = useRoomStore((s) => s.setSelectedQuiz);
  const { emit } = useSocket();

  const handleSelectQuiz = async (quizId: string) => {
    if (!room) return;
    const selectedQuiz = quizzes?.find((quiz) => quiz.id === quizId);

    try {
      if (selectedQuiz) {
        setSelectedQuiz({
          id: selectedQuiz.id,
          name: selectedQuiz.name,
          difficulty: selectedQuiz.difficulty,
          totalQuestions: selectedQuiz.questions?.length ?? 0,
        });
      }
      await emit('select-quiz', { roomId: room.id, quizId });
      router.back();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <Text>Cargando quizzes...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Seleccionar quiz</Text>
        <Text style={styles.subtitle}>Elegí el quiz para esta partida</Text>
      </View>

      <FlatList
        data={quizzes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No hay quizzes disponibles</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => handleSelectQuiz(item.id)}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.cardName}>{item.name}</Text>
              <View
                style={[
                  styles.difficultyBadge,
                  { backgroundColor: DIFFICULTY_COLORS[item.difficulty] },
                ]}
              >
                <Text style={styles.difficultyText}>
                  {DIFFICULTY_LABELS[item.difficulty]}
                </Text>
              </View>
            </View>
            <Text style={styles.cardMeta}>
              {item.questions?.length ?? 0} preguntas
            </Text>
          </Pressable>
        )}
      />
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
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.textMuted,
  },
  card: {
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardName: {
    fontSize: 16,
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
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 8,
  },
});
