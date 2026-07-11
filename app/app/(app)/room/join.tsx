import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { roomService } from '@/services/room.service';
import { useSocket } from '@/hooks/use-socket';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { getErrorMessage } from '@/lib';
import { Colors } from '@/constants/theme';

export default function JoinRoomScreen() {
  const [code, setCode] = useState('');
  const user = useAuthStore((s) => s.user);
  const { setRoom, setIsHost, clearRoom } = useRoomStore();
  const { emit } = useSocket();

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

  const handleCodeChange = (text: string) => {
    setCode(text.toUpperCase().slice(0, 8));
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Unirse a sala</Text>
        <Text style={styles.subtitle}>Ingresá el código que te compartieron</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Código de sala</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: ABCD1234"
            placeholderTextColor={Colors.textMuted}
            value={code}
            onChangeText={handleCodeChange}
            autoCapitalize="characters"
            maxLength={8}
            autoFocus
          />
          <Text style={styles.hint}>{code.length}/8 caracteres</Text>
        </View>

        {joinMutation.isError && (
          <Text style={styles.errorText}>
            {getErrorMessage(joinMutation.error)}
          </Text>
        )}
      </View>

      <View style={styles.footer}>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.back()}
          disabled={joinMutation.isPending}
        >
          <Text style={styles.secondaryButtonText}>Cancelar</Text>
        </Pressable>
        <Pressable
          style={[styles.button, code.length !== 8 && styles.buttonDisabled]}
          onPress={() => joinMutation.mutate()}
          disabled={code.length !== 8 || joinMutation.isPending}
        >
          {joinMutation.isPending ? (
            <ActivityIndicator color={Colors.onPrimary} />
          ) : (
            <Text style={styles.buttonText}>Unirse</Text>
          )}
        </Pressable>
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
    backgroundColor: Colors.success,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.onPrimary,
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
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 16,
    fontSize: 24,
    textAlign: 'center',
    letterSpacing: 4,
    backgroundColor: Colors.surface,
    fontWeight: 'bold',
  },
  hint: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  errorText: {
    fontSize: 14,
    color: Colors.danger,
    textAlign: 'center',
    marginTop: 16,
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
    backgroundColor: Colors.success,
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
secondaryButton: {
    flex: 1,
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryButtonText: {
    color: Colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
});
