import { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { roomService } from '@/services/room.service';
import { useSocket } from '@/hooks/use-socket';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { getErrorMessage } from '@/lib';

export default function CreateRoomScreen() {
  const user = useAuthStore((s) => s.user);
  const { setRoom, setIsHost, clearRoom } = useRoomStore();
  const room = useRoomStore((s) => s.room);
  const { on, emit } = useSocket();

  const createRoomMutation = useMutation({
    mutationFn: async () => {
      const data = await roomService.create({ hostId: user?.id });
      const joinedRoom = await emit('join-room', {
        roomId: data.id,
        userId: user?.id,
        playerId: user?.id,
      });
      return joinedRoom ?? data;
    },
    onSuccess: (data) => {
      setRoom(data);
      setIsHost(true);
    },
  });

  useEffect(() => {
    clearRoom();
    createRoomMutation.mutate();
  }, []);

  useEffect(() => {
    if (!room) return;

    const unsubJoin = on('player-joined', (data: any) => {
      const roomStore = useRoomStore.getState();
      if (roomStore.room?.id === room.id) {
        useRoomStore.getState().setPlayers(data.players);
      }
    });

    const unsubLeave = on('player-left', (data: any) => {
      const roomStore = useRoomStore.getState();
      if (roomStore.room?.id === room.id) {
        useRoomStore.getState().setPlayers(data.players);
      }
    });

    return () => {
      unsubJoin();
      unsubLeave();
    };
  }, [room, on]);

  if (createRoomMutation.isPending || !room) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Creando sala...</Text>
      </View>
    );
  }

  if (createRoomMutation.isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Error</Text>
        <Text style={styles.errorText}>
          {getErrorMessage(createRoomMutation.error)}
        </Text>
        <Pressable
          style={styles.button}
          onPress={() => createRoomMutation.mutate()}
        >
          <Text style={styles.buttonText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  const players = room.players ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sala creada</Text>
        <Text style={styles.subtitle}>Compartí este código con tus amigos</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.codeContainer}>
          <Text style={styles.codeLabel}>Código de sala</Text>
          <Text style={styles.code}>{room.roomCode}</Text>
        </View>

        <View style={styles.playersSection}>
          <Text style={styles.playersTitle}>
            Jugadores ({players.length})
          </Text>
          <View style={styles.playersList}>
            {players.length === 0 ? (
              <Text style={styles.emptyPlayers}>Esperando jugadores...</Text>
            ) : (
              players.map((player) => (
                <View key={player.id} style={styles.playerItem}>
                  <View style={styles.playerAvatar}>
                    <Text style={styles.playerAvatarText}>
                      {player.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.playerName}>
                    {player.name}
                    {player.id === user?.id && ' (vos)'}
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => {
            clearRoom();
            router.back();
          }}
        >
          <Text style={styles.secondaryButtonText}>Cancelar</Text>
        </Pressable>
        <Pressable
          style={[styles.button, players.length === 0 && styles.buttonDisabled]}
          onPress={() => router.push('/(app)/room/lobby')}
          disabled={players.length === 0}
        >
          <Text style={styles.buttonText}>Ir al lobby</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ef4444',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  header: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#0a7ea4',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  codeContainer: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#f9f9f9',
    borderRadius: 16,
    marginBottom: 24,
  },
  codeLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  code: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#0a7ea4',
    letterSpacing: 4,
  },
  playersSection: {
    flex: 1,
  },
  playersTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111',
    marginBottom: 16,
  },
  playersList: {
    gap: 8,
  },
  emptyPlayers: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    paddingVertical: 20,
  },
  playerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  playerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0a7ea4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  playerAvatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  playerName: {
    fontSize: 16,
    color: '#333',
  },
  footer: {
    padding: 20,
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  button: {
    flex: 1,
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  secondaryButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
});
