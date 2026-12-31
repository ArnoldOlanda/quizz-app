import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { usePendingJoinStore } from '@/stores/pending-join.store';
import { toast } from '@/stores/toast.store';
import { useSocket } from '@/hooks/use-socket';
import { useQuizzes } from '@/hooks/use-quiz';
import { roomService } from '@/services/room.service';
import { getErrorMessage } from '@/lib';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  letterSpacings,
  spacing,
} from '@/constants/design-system';
import { AppButton } from '@/components/ui/app-button';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Surface } from '@/components/ui/surface';
import { TextField } from '@/components/ui/text-field';
import { QuizPickerModal } from '@/components/ui/quiz-picker-modal';

/** Length of a room code, as it is read out loud in a room. */
const CODE_LENGTH = 8;

/** Inline message for a room code that is not complete yet. */
const CODE_LENGTH_ERROR = 'El código debe tener 8 caracteres';

export default function HomeScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { room: currentRoom, setRoom, setIsHost, clearRoom, setRoomWithQuiz } =
    useRoomStore();
  const { emit } = useSocket();
  const { data: quizzes } = useQuizzes();

  const [code, setCode] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerPurpose, setPickerPurpose] = useState<'create' | 'solo' | null>(
    null
  );
  const [joinError, setJoinError] = useState<string | null>(null);

  const joinMutation = useMutation({
    mutationFn: async (rawCode: string) => {
      const trimmedCode = rawCode.trim().toUpperCase();
      if (trimmedCode.length !== CODE_LENGTH) {
        throw new Error(CODE_LENGTH_ERROR);
      }
      const room = await roomService.findByCode(trimmedCode);
      if (currentRoom?.id === room.id) {
        // Already in this room: joining again would list the player twice.
        return currentRoom;
      }
      if (currentRoom) {
        await emit('leave-room', { roomId: currentRoom.id });
      }
      clearRoom();
      await emit('join-room', {
        roomId: room.id,
      });
      return room;
    },
    onSuccess: (room) => {
      setRoom(room);
      setIsHost(false);
      router.replace('/(app)/room/lobby');
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      if (message === CODE_LENGTH_ERROR) {
        setJoinError(message);
        return;
      }
      toast.error('Error', message);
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
      const room = await roomService.create({ quizId });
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
      toast.error('Error', getErrorMessage(error));
    },
  });

  // A join link hands its code over through the store, also while this screen
  // is already open. The code goes to the field, so a failed join can be
  // retried, and the player joins the room without another tap.
  const pendingCode = usePendingJoinStore((s) => s.code);
  const clearPendingCode = usePendingJoinStore((s) => s.clear);
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  if (pendingCode !== appliedCode) {
    // Adjusting state while rendering: only this screen's own state changes.
    setAppliedCode(pendingCode);
    if (pendingCode) {
      setCode(pendingCode.slice(0, CODE_LENGTH));
      setJoinError(null);
    }
  }
  const { mutate: joinRoom } = joinMutation;
  useEffect(() => {
    if (pendingCode) {
      clearPendingCode();
      joinRoom(pendingCode.slice(0, CODE_LENGTH));
    }
  }, [pendingCode, clearPendingCode, joinRoom]);

  const handleCodeChange = (text: string) => {
    setCode(text.toUpperCase().slice(0, CODE_LENGTH));
    setJoinError(null);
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

  // The join action is offered as soon as the player typed something. An
  // incomplete code is reported under the field only after that attempt.
  const canJoin = code.length > 0 && !joinMutation.isPending;
  const codeError = joinError;

  return (
    <View style={styles.root}>
      <ScreenHeader testID="home-header" title="Home" subtitle={user?.name} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Surface style={styles.joinSurface}>
          <Text style={styles.joinHeading}>Unirse con código</Text>

          <TextField
            label="Código de sala"
            value={code}
            onChangeText={handleCodeChange}
            placeholder="ABCD1234"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={CODE_LENGTH}
            keyboardType="visible-password"
            style={styles.codeInput}
            helperText={`${code.length}/${CODE_LENGTH}`}
            error={codeError ?? undefined}
          />

          <AppButton
            label={joinMutation.isPending ? 'Uniéndose…' : 'Unirse'}
            onPress={() => joinMutation.mutate(code)}
            variant="primary"
            trailingIcon="arrow-forward"
            fullWidth
            disabled={!canJoin}
            loading={joinMutation.isPending}
          />
        </Surface>

        <Text style={styles.sectionLabel}>Empezar</Text>

        <View style={styles.createAction}>
          <AppButton
            label="Crear sala"
            onPress={handleOpenCreatePicker}
            variant="secondary"
            icon="add-circle"
            fullWidth
          />
        </View>

        <View style={styles.secondaryRow}>
          <View style={styles.secondaryItem}>
            <AppButton
              label="Practicar solo"
              onPress={handleOpenSoloPicker}
              variant="secondary"
              icon="school-outline"
              fullWidth
            />
          </View>

          <View style={styles.secondaryItem}>
            <AppButton
              label="Mis quizzes"
              onPress={() => router.push('/(app)/(tabs)/quizzes')}
              variant="secondary"
              icon="library-outline"
              fullWidth
            />
          </View>
        </View>

        <QuizPickerModal
          visible={pickerVisible}
          onClose={() => setPickerVisible(false)}
          onSelect={handlePickQuiz}
        />
      </ScrollView>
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
    paddingBottom: spacing.xxl,
  },
  joinSurface: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  joinHeading: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
  },
  codeInput: {
    textAlign: 'center',
    letterSpacing: letterSpacings.code,
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.title,
  },
  sectionLabel: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
    marginHorizontal: spacing.lg,
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
  createAction: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
  },
  secondaryItem: {
    flex: 1,
  },
});
