import { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useSocket } from '@/hooks/use-socket';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { useGameStore } from '@/stores/game.store';
import { Difficulty, type GameStartedEvent } from '@/types';
import { Colors } from '@/constants/theme';

/*
 * Trade-off: the host used to pick the quiz here (it lived on /room/select-quiz
 * and emitted the `select-quiz` socket event). After the host flow refactor, the
 * quiz is locked-in at create-time so this screen receives it pre-selected.
 *
 * Re-opening quiz selection post-creation needs backend support (the current
 * `select-quiz` gateway handler creates a fresh Game on each invocation, which
 * would leave a stray orphan). For this iteration the host must close the room
 * and create a new one to pick a different quiz. The "Controles del host"
 * section is intentionally absent; the `quiz-selected` socket handler is kept
 * defensively in case the backend ever broadcasts a mid-flight swap.
 */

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

export default function LobbyScreen() {
  const user = useAuthStore((s) => s.user);
  const room = useRoomStore((s) => s.room);
  const isHost = useRoomStore((s) => s.isHost);
  const gameId = useRoomStore((s) => s.gameId);
  const selectedQuiz = useRoomStore((s) => s.selectedQuiz);
  const { setGameId, setTotalQuestions } = useGameStore();
  const { on, emit } = useSocket();
  const isFocused = useIsFocused();

  useEffect(() => {
    if (!room) {
      return;
    }

    const unsubJoin = on('player-joined', (data: any) => {
      if (room.id) {
        useRoomStore.getState().setPlayers(data.players);
      }
    });

    const unsubLeave = on('player-left', (data: any) => {
      if (room.id) {
        useRoomStore.getState().setPlayers(data.players);
      }
    });

    const unsubQuizSelected = on('quiz-selected', (data: any) => {
      useRoomStore.getState().setGameId(data.game.id);
      useRoomStore.getState().setSelectedQuiz({
        id: data.quiz.id,
        name: data.quiz.name,
        difficulty: data.quiz.difficulty,
        totalQuestions: data.quiz.totalQuestions ?? 0,
      });
    });

    const unsubGameStarted = on('game-started', (data: GameStartedEvent) => {
      setGameId(data.gameId);
      setTotalQuestions(data.totalQuestions);
      router.push('/(app)/game/play');
    });

    const unsubRoomClosed = on('room-closed', () => {
      Alert.alert('Sala cerrada', 'El host cerró la sala');
      useRoomStore.getState().clearRoom();
      router.replace('/(app)');
    });

    return () => {
      unsubJoin();
      unsubLeave();
      unsubQuizSelected();
      unsubGameStarted();
      unsubRoomClosed();
    };
  }, [room, on, setGameId, setTotalQuestions]);

  useEffect(() => {
    if (!room && isFocused) {
      router.replace('/(app)');
    }
  }, [isFocused, room]);

  if (!room) {
    return null;
  }

  const players = room.players ?? [];

  const handleStartGame = async () => {
    if (!room) return;

    try {
      await emit('start-game', useRoomStore.getState().gameId);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const handleLeaveRoom = async () => {
    if (!room || !user) return;

    try {
      await emit('leave-room', { roomId: room.id, playerId: user.id });
      useRoomStore.getState().clearRoom();
      router.replace('/(app)');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const handleCloseRoom = async () => {
    if (!room || !user) return;

    Alert.alert(
      'Cerrar sala',
      '¿Seguro que querés cerrar la sala? Todos los jugadores serán expulsados.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar',
          style: 'destructive',
          onPress: async () => {
            try {
              await emit('close-room', { roomCode: room.roomCode, hostId: user.id });
              useRoomStore.getState().clearRoom();
              router.replace('/(app)');
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Lobby</Text>
        <View style={styles.codeBadge}>
          <Text style={styles.codeLabel}>Código</Text>
          <Text style={styles.code}>{room.roomCode}</Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Jugadores ({players.length})
          </Text>
          <View style={styles.playersList}>
            {players.map((player) => (
              <View key={player.id} style={styles.playerItem}>
                <View style={styles.playerAvatar}>
                  <Text style={styles.playerAvatarText}>
                    {player.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>
                    {player.name}
                    {player.id === user?.id && ' (vos)'}
                  </Text>
                  {room.host?.id === player.id && (
                    <Text style={styles.hostBadge}>Host</Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quiz seleccionado</Text>
          {selectedQuiz ? (
            <View style={styles.quizCard}>
              <View style={styles.quizCardHeader}>
                <Text style={styles.quizName}>{selectedQuiz.name}</Text>
                <View
                  style={[
                    styles.quizDifficultyBadge,
                    { backgroundColor: DIFFICULTY_COLORS[selectedQuiz.difficulty] },
                  ]}
                >
                  <Text style={styles.quizDifficultyText}>
                    {DIFFICULTY_LABELS[selectedQuiz.difficulty]}
                  </Text>
                </View>
              </View>
              <Text style={styles.quizMeta}>
                {selectedQuiz.totalQuestions} preguntas
              </Text>
            </View>
          ) : (
            <View style={styles.quizEmptyCard}>
              <Text style={styles.quizEmptyText}>
                {isHost
                  ? 'Todavía no seleccionaste un quiz.'
                  : 'Esperando a que el host seleccione un quiz.'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {isHost ? (
          <>
            <Pressable style={styles.dangerButton} onPress={handleCloseRoom}>
              <Text style={styles.dangerButtonText}>Cerrar sala</Text>
            </Pressable>
            <Pressable
              style={[
                styles.button,
                (!gameId || players.length < 2) && styles.buttonDisabled,
              ]}
              onPress={handleStartGame}
              disabled={!gameId || players.length < 2}
            >
              <Text style={styles.buttonText}>Iniciar partida</Text>
            </Pressable>
          </>
        ) : (
          <Pressable style={styles.button} onPress={handleLeaveRoom}>
            <Text style={styles.buttonText}>Salir de la sala</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.onPrimary,
  },
  codeBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  codeLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
    textTransform: 'uppercase',
  },
  code: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.onPrimary,
    letterSpacing: 2,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 12,
  },
  playersList: {
    gap: 8,
  },
  playerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: Colors.surface,
    borderRadius: 8,
  },
  playerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  playerAvatarText: {
    color: Colors.onPrimary,
    fontSize: 18,
    fontWeight: 'bold',
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 16,
    color: Colors.text,
  },
  hostBadge: {
    fontSize: 12,
    color: Colors.success,
    fontWeight: '600',
  },
  quizCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quizCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  quizName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  quizDifficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  quizDifficultyText: {
    color: Colors.onPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  quizMeta: {
    marginTop: 8,
    fontSize: 13,
    color: Colors.textMuted,
  },
  quizEmptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quizEmptyText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  footer: {
    padding: 20,
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  button: {
    flex: 1,
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: Colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  dangerButton: {
    flex: 1,
    backgroundColor: Colors.dangerBackground,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.danger,
  },
  dangerButtonText: {
    color: Colors.danger,
    fontSize: 16,
    fontWeight: '600',
  },
});
