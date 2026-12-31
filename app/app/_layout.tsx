import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { QueryClientProvider } from '@tanstack/react-query';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
} from '@expo-google-fonts/space-grotesk';
import { Slot, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { queryClient, tokenStorage } from '@/lib';
import { configureAudio } from '@/lib/audio';
import { useAuthStore } from '@/stores/auth.store';
import { useAudioSettingsStore } from '@/stores/audio-settings.store';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ToastHost } from '@/components/ui/toast-host';
import { colors, fontFamilies } from '@/constants/design-system';
import { navigationTheme } from '@/theme/navigation';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const isLoading = useAuthStore((s) => s.isLoading);
  const hydrate = useAuthStore((s) => s.hydrate);

  const [fontsLoaded, fontError] = useFonts({
    [fontFamilies.regular]: SpaceGrotesk_400Regular,
    [fontFamilies.medium]: SpaceGrotesk_500Medium,
    [fontFamilies.semibold]: SpaceGrotesk_600SemiBold,
  });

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

  // The audio mode and the stored music/effects choice are ready before any
  // screen asks for a sound.
  useEffect(() => {
    void configureAudio();
    void useAudioSettingsStore.getState().hydrate();
  }, []);

  // Screens must not lay out before the typeface exists: Android measures the
  // text with the fallback font and then clips it once Space Grotesk is wider.
  // A failed font load still lets the app through.
  const fontsReady = fontsLoaded || fontError !== null;

  useEffect(() => {
    // The splash screen waits for the bundled typeface so the first frame is
    // already set in it. A failed font load must never keep the app hidden.
    if (!isLoading && fontsReady) {
      SplashScreen.hideAsync();
    }
  }, [isLoading, fontsReady]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider value={navigationTheme}>
            <BottomSheetModalProvider>
              {isLoading || !fontsReady ? (
                <View
                  style={{
                    flex: 1,
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: colors.canvas,
                  }}
                >
                  <ActivityIndicator size="large" color={colors.text} />
                </View>
              ) : (
                <Slot />
              )}
              <StatusBar style="auto" />
            </BottomSheetModalProvider>
            {/* After the sheet provider so a toast also shows over an open sheet. */}
            <ToastHost />
            <ConfirmDialog />
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
