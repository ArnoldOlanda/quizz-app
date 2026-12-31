import { Redirect, Stack } from 'expo-router';
import { QuizDetailsSheet } from '@/components/quiz-details-sheet';
import { useConnectionToast } from '@/hooks/use-connection-toast';
import { useRejoinOnReconnect } from '@/hooks/use-rejoin-on-reconnect';
import { useAuthStore } from '@/stores/auth.store';

export default function AppLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  useRejoinOnReconnect();
  useConnectionToast();

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="quiz/[id]" />
        <Stack.Screen name="quiz/create" />
        <Stack.Screen name="quiz/edit/[id]" />
        <Stack.Screen name="room/lobby" />
        <Stack.Screen name="game/play" />
        <Stack.Screen name="game/practice/[quizId]" />
        <Stack.Screen name="game/results" />
        <Stack.Screen name="game/history/index" />
        <Stack.Screen name="game/history/[gameId]" />
      </Stack>

      {/* The quiz data sheet is presented from one place, so the library
          and the quiz picker open the same sheet. It lives above the stack
          so it covers whichever screen opened it. */}
      <QuizDetailsSheet />
    </>
  );
}
