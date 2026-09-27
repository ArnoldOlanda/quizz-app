import { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMutation } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { useSocket } from '@/hooks/use-socket';
import { useQuizzes } from '@/hooks/use-quiz';
import { roomService } from '@/services/room.service';
import { getErrorMessage } from '@/lib';
import { Colors } from '@/constants/theme';
import { ActionCard } from '@/components/ui/action-card';
import { StatChip } from '@/components/ui/stat-chip';
import { QuizPickerModal } from '@/components/ui/quiz-picker-modal';

export default function HomeScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { setRoom, setIsHost, clearRoom, setRoomWithQuiz } = useRoomStore();
  const { emit } = useSocket();
  const { data: quizzes } = useQuizzes();

  const [code, setCode] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerPurpose, setPickerPurpose] = useState<'create' | 'solo' | null>(
    null,
  );

  const initial = user?.name?.charAt(0).toUpperCase() ?? '?';

  const joinMutation = useMutation({
    mutationFn: async () => {
      const trimmedCode = code.trim().toUpperCase();
      if (trimmedCode.length !== 8) {
        throw new Error('El código debe tener 8 caracteres');
      }
      const room = await roomService.findByCode(trimmedCode);
      clearRoom();
      await emit('join-room', {
        roomId: room.id,
        userId: user?.id,
        playerId: user?.id,
      });
      return room;
    },
    onSuccess: (room) => {
      setRoom(room);
      setIsHost(false);
      router.replace('/(app)/room/lobby');
    },
    onError: (error) => {
      Alert.alert('Error', getErrorMessage(error));
    },
  });

  const createRoomMutation = useMutation({
    mutationFn: async (quizId: string) => {
      if (!user?.id) {
        throw new Error('No hay un usuario autenticado');
      }
      // Single atomic POST: backend now creates Room + Game in one shot
      // when quizId is provided; response includes the games relation so we
      // can read the freshly created gameId for the lobby.
      const room = await roomService.create({ hostId: user.id, quizId });
      const gameId = room.games?.[0]?.id;
      if (!gameId) {
        throw new Error('No se pudo iniciar el juego para este quiz');
      }
      const quiz = quizzes?.find((q) => q.id === quizId);
      if (!quiz) {
        throw new Error('Quiz no encontrado en la biblioteca');
      }
      await emit('join-room', {
        roomId: room.id,
        userId: user.id,
        playerId: user.id,
      });
      return { room, gameId, quiz };
    },
    onSuccess: ({ room, gameId, quiz }) => {
      setRoomWithQuiz(room, gameId, {
        id: quiz.id,
        name: quiz.name,
        difficulty: quiz.difficulty,
        totalQuestions: quiz.questions?.length ?? 0,
      });
      setIsHost(true);
      router.replace('/(app)/room/lobby');
    },
    onError: (error) => {
      Alert.alert('Error', getErrorMessage(error));
    },
  });

  const handleCodeChange = (text: string) => {
    setCode(text.toUpperCase().slice(0, 8));
  };

  const handlePickQuiz = (quizId: string) => {
    if (pickerPurpose === 'solo') {
      router.push(`/(app)/game/practice/${quizId}`);
    } else {
      createRoomMutation.mutate(quizId);
    }
    setPickerPurpose(null);
  };

  const handleOpenCreatePicker = () => {
    setPickerPurpose('create');
    setPickerVisible(true);
  };

  const handleOpenSoloPicker = () => {
    setPickerPurpose('solo');
    setPickerVisible(true);
  };

  const canJoin = code.length === 8 && !joinMutation.isPending;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.hero}>
        <View style={styles.heroHeader}>
          <View style={styles.avatar}>
            {user?.avatar ? (
              <Image
                source={{ uri: user.avatar }}
                style={styles.avatarImage}
                contentFit="cover"
              />
            ) : (
              <Text style={styles.avatarText}>{initial}</Text>
            )}
          </View>
          <View style={styles.heroText}>
            <Text style={styles.greeting}>Hola, {user?.name ?? 'jugador'}</Text>
            <Text style={styles.heroTitle}>Listo para jugar</Text>
          </View>
        </View>

        <View style={styles.stats}>
          <StatChip icon="game-controller" value={0} label="partidas" />
          <StatChip icon="flame" value={0} label="racha" />
          <StatChip icon="trophy" value={0} label="XP" />
        </View>
      </View>

      <View style={styles.joinCard}>
        <View style={styles.joinHeader}>
          <View style={styles.joinHeaderLeft}>
            <View style={styles.joinIconWrap}>
              <Ionicons name="log-in" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.joinTitle}>Unirse con código</Text>
          </View>
          <Text style={styles.joinCounter}>{code.length}/8</Text>
        </View>

        <TextInput
          style={styles.codeInput}
          placeholder="ABCD1234"
          placeholderTextColor={Colors.textMuted}
          value={code}
          onChangeText={handleCodeChange}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={8}
          keyboardType="visible-password"
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Unirse a la sala"
          onPress={() => joinMutation.mutate()}
          disabled={!canJoin}
          style={({ pressed }) => [
            styles.joinButton,
            !canJoin && styles.joinButtonDisabled,
            pressed && canJoin && styles.joinButtonPressed,
          ]}
        >
          <Text style={styles.joinButtonText}>
            {joinMutation.isPending ? 'Uniéndose...' : 'Unirse'}
          </Text>
          {!joinMutation.isPending && (
            <Ionicons name="arrow-forward" size={18} color={Colors.onPrimary} />
          )}
        </Pressable>
      </View>

      <View style={styles.soloSection}>
        <ActionCard
          icon="school"
          title="Practicar solo"
          subtitle="Jugá sin esperar a otros"
          color={Colors.primary}
          onPress={handleOpenSoloPicker}
        />
      </View>

      <View style={styles.actions}>
        <ActionCard
          icon="add-circle"
          title="Crear sala"
          color={Colors.accent}
          onPress={handleOpenCreatePicker}
          style={styles.actionCardFlex}
        />
        <ActionCard
          icon="book"
          title="Mis quizzes"
          color={Colors.success}
          onPress={() => router.push('/(app)/(tabs)/quizzes')}
          style={styles.actionCardFlex}
        />
      </View>

      <QuizPickerModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onSelect={handlePickQuiz}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingBottom: 24,
  },
  hero: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 56,
    height: 56,
  },
  avatarText: {
    color: Colors.onPrimary,
    fontSize: 24,
    fontWeight: '700',
  },
  heroText: {
    flex: 1,
  },
  greeting: {
    fontSize: 14,
    color: Colors.onPrimary,
    opacity: 0.9,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.onPrimary,
    marginTop: 2,
  },
  stats: {
    flexDirection: 'row',
    marginTop: 18,
    gap: 8,
  },

  joinCard: {
    marginHorizontal: 16,
    marginTop: 20,
    padding: 18,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
  },
  joinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  joinHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  joinIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  joinCounter: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  codeInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 22,
    textAlign: 'center',
    letterSpacing: 4,
    backgroundColor: Colors.background,
    color: Colors.text,
    fontWeight: '700',
  },
  joinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  joinButtonDisabled: {
    opacity: 0.5,
  },
  joinButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  joinButtonText: {
    color: Colors.onPrimary,
    fontSize: 15,
    fontWeight: '700',
  },

  soloSection: {
    paddingHorizontal: 16,
    marginTop: 14,
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 12,
    gap: 12,
  },
  actionCardFlex: {
    flex: 1,
  },
});
