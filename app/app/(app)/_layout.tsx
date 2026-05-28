import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '@/stores/auth.store';

export default function AppLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="quiz/[id]" />
      <Stack.Screen name="quiz/create" />
      <Stack.Screen name="quiz/edit/[id]" />
      <Stack.Screen name="room/create" />
      <Stack.Screen name="room/join" />
      <Stack.Screen name="room/lobby" />
      <Stack.Screen name="room/select-quiz" />
      <Stack.Screen name="game/play" />
      <Stack.Screen name="game/results" />
    </Stack>
  );
}
