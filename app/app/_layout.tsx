import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { queryClient, tokenStorage } from '@/lib';
import { useAuthStore } from '@/stores/auth.store';
import { Colors } from '@/constants/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const isLoading = useAuthStore((s) => s.isLoading);
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    async function loadInitialAuth() {
      try {
        const token = await tokenStorage.getAccessToken();
        hydrate(null, token);
      } catch {
        hydrate(null, null);
      }
    }
    loadInitialAuth();
  }, [hydrate]);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={DarkTheme}>
        {isLoading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
            <ActivityIndicator size="large" color={Colors.text} />
          </View>
        ) : (
          <Slot />
        )}
        <StatusBar style="light" />
      </ThemeProvider>
    </QueryClientProvider>
  );
}