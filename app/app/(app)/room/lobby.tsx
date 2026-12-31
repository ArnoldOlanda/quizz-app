import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Share,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useIsFocused, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSocket } from '@/hooks/use-socket';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { useGameStore } from '@/stores/game.store';
import { buildRoomShareMessage } from '@/lib/room-share';
import { useBackgroundMusic } from '@/hooks/use-audio';
import type { GameStartedEvent } from '@/types';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  letterSpacings,
  radii,
  spacing,
} from '@/constants/design-system';
import { AppButton } from '@/components/ui/app-button';
import { DifficultyTag } from '@/components/ui/difficulty-tag';
import { EmptyState } from '@/components/ui/empty-state';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Surface } from '@/components/ui/surface';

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

export default function LobbyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const room = useRoomStore((s) => s.room);
  const isHost = useRoomStore((s) => s.isHost);
  const gameId = useRoomStore((s) => s.gameId);
  const selectedQuiz = useRoomStore((s) => s.selectedQuiz);
  const { setGameId, setTotalQuestions } = useGameStore();
  const { on, emit } = useSocket();
  const isFocused = useIsFocused();
  useBackgroundMusic('lobby');
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (copiedTimer.current) {
        clearTimeout(copiedTimer.current);
      }
    },
    []
  );

  const roomCode = room?.roomCode;

  const handleCopyCode = useCallback(async () => {
    if (!roomCode) {
      return;
    }

    try {
      await Clipboard.setStringAsync(roomCode);
    } catch {
      Alert.alert('No se pudo copiar', 'Inténtalo de nuevo.');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    setCopied(true);

    if (copiedTimer.current) {
      clearTimeout(copiedTimer.current);
    }
    copiedTimer.current = setTimeout(() => setCopied(false), 2000);
  }, [roomCode]);

  const handleShareCode = useCallback(async () => {
    if (!roomCode) {
      return;
    }

    try {
      await Share.share({ message: buildRoomShareMessage(roomCode) });
    } catch {
      Alert.alert('No se pudo compartir', 'Inténtalo de nuevo.');
    }
  }, [roomCode]);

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
  }, [room, on, setGameId, setTotalQuestions, router]);

  useEffect(() => {
    if (!room && isFocused) {
      router.replace('/(app)');
    }
  }, [isFocused, room, router]);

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
      await emit('leave-room', { roomId: room.id });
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
      '¿Seguro que quieres cerrar la sala? Todos los jugadores serán expulsados.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar',
          style: 'destructive',
          onPress: async () => {
            try {
              await emit('close-room', { roomCode: room.roomCode });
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

  const subtitle = selectedQuiz
    ? selectedQuiz.name
    : isHost
      ? 'Espera a que se sumen jugadores'
      : 'Esperando a que el host arranque';

  return (
    <View style={styles.root}>
      <ScreenHeader testID="lobby-header" title="Sala" subtitle={subtitle} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Surface tone="accent" testID="room-code" style={styles.codeBlock}>
          <Text style={styles.codeLabel}>Código de sala</Text>
          <Text
            accessibilityLabel={`Código de sala ${room.roomCode}`}
            style={styles.code}
          >
            {room.roomCode}
          </Text>

          <View style={styles.codeActions}>
            <AppButton
              testID="copy-room-code"
              label={copied ? '¡Copiado!' : 'Copiar'}
              icon={copied ? 'checkmark' : 'copy-outline'}
              variant="secondary"
              size="small"
              onPress={handleCopyCode}
              accessibilityLabel="Copiar código de sala"
              style={styles.codeAction}
            />
            <AppButton
              testID="share-room-code"
              label="Compartir"
              icon="share-outline"
              size="small"
              onPress={handleShareCode}
              accessibilityLabel="Compartir código de sala"
              style={styles.codeAction}
            />
          </View>
        </Surface>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Jugadores ({players.length})</Text>

          <Surface style={styles.block}>
            {players.map((player, index) => (
              <View
                key={player.id}
                testID={`player-row-${player.id}`}
                style={[
                  styles.playerRow,
                  index < players.length - 1 ? styles.playerRowDivider : null,
                ]}
              >
                <View style={styles.playerAvatar}>
                  <Text style={styles.playerAvatarText}>
                    {player.name.charAt(0).toUpperCase()}
                  </Text>
                </View>

                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>
                    {player.name}
                    {player.id === user?.id && ' (tú)'}
                  </Text>
                </View>

                {room.host?.id === player.id ? (
                  <View style={styles.hostTag}>
                    <Text style={styles.hostTagText}>Host</Text>
                  </View>
                ) : null}
              </View>
            ))}
          </Surface>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Quiz seleccionado</Text>

          {selectedQuiz ? (
            <Surface testID="selected-quiz" style={styles.block}>
              <View style={styles.quizHeader}>
                <Text style={styles.quizName}>{selectedQuiz.name}</Text>
                <DifficultyTag difficulty={selectedQuiz.difficulty} />
              </View>
              <Text style={styles.quizMeta}>
                {selectedQuiz.totalQuestions} preguntas
              </Text>
            </Surface>
          ) : (
            <EmptyState
              style={styles.emptyState}
              title={
                isHost
                  ? 'Todavía no seleccionaste un quiz.'
                  : 'Esperando a que el host seleccione un quiz.'
              }
            />
          )}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        {isHost ? (
          <>
            <AppButton
              label="Iniciar partida"
              onPress={handleStartGame}
              variant="primary"
              fullWidth
              disabled={!gameId || players.length < 2}
            />
            <AppButton
              label="Cerrar sala"
              onPress={handleCloseRoom}
              variant="secondary"
              fullWidth
            />
          </>
        ) : (
          <AppButton
            label="Salir"
            onPress={handleLeaveRoom}
            variant="ghost"
            fullWidth
          />
        )}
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
    paddingBottom: spacing.xxl,
  },
  codeBlock: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
  codeActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  codeAction: {
    flex: 1,
  },
  codeLabel: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
  code: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.display,
    letterSpacing: letterSpacings.code,
  },
  section: {
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  sectionLabel: {
    marginHorizontal: spacing.lg,
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
  block: {
    marginHorizontal: spacing.lg,
  },
  emptyState: {
    marginHorizontal: spacing.lg,
    paddingHorizontal: 0,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingVertical: spacing.sm,
  },
  playerRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  playerAvatar: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerAvatarText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.label,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
  hostTag: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  hostTagText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.caption,
  },
  quizHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  quizName: {
    flex: 1,
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.body,
  },
  quizMeta: {
    marginTop: spacing.sm,
    color: colors.textSubtle,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.canvas,
  },
});
