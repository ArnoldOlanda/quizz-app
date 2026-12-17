import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useActivateAccount } from '@/hooks/use-auth';
import { AppButton } from '@/components/ui/app-button';
import { EmptyState } from '@/components/ui/empty-state';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';

/**
 * Activate account — "Mesa de ronda".
 *
 * Receives the activation deep link (`com.arnoldolanda.quizzapp://activate?token=...`), consumes the
 * token once and writes the outcome: loading, success or a written reason.
 */

type ActivationStatus = 'loading' | 'success' | 'error';

export default function ActivateScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const insets = useSafeAreaInsets();
  const activateMutation = useActivateAccount();
  const [status, setStatus] = useState<ActivationStatus>('loading');
  // The token already sent: a re-render must never consume it twice.
  const firedToken = useRef<string | null>(null);

  useEffect(() => {
    if (!token || firedToken.current === token) {
      return;
    }

    firedToken.current = token;
    setStatus('loading');
    activateMutation.mutate(token, {
      onSuccess: () => setStatus('success'),
      onError: () => setStatus('error'),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const goToLogin = () => router.replace('/(auth)/login');
  const frame = { paddingTop: insets.top, paddingBottom: insets.bottom };

  if (!token) {
    return (
      <View style={styles.container}>
        <View style={[styles.centered, frame]}>
          <EmptyState
            testID="activate-missing-token"
            title="Falta el token de activación"
            description="Este link está incompleto. Abrí de nuevo el link del mail o pedí uno nuevo."
            action={<AppButton label="Volver a iniciar sesión" onPress={goToLogin} />}
          />
        </View>
      </View>
    );
  }

  if (status === 'loading') {
    return (
      <View style={styles.container}>
        <View style={[styles.centered, frame]} testID="activate-loading">
          <ActivityIndicator size="large" color={colors.textMuted} />
          <Text style={styles.loadingText}>Activando tu cuenta...</Text>
        </View>
      </View>
    );
  }

  if (status === 'success') {
    return (
      <View style={styles.container}>
        <View style={[styles.centered, frame]}>
          <EmptyState
            testID="activate-success"
            title="Cuenta activada"
            description="Listo, ya podés entrar con tu email y tu contraseña."
            action={<AppButton label="Ir a iniciar sesión" onPress={goToLogin} />}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.centered, frame]}>
        <EmptyState
          testID="activate-error"
          title="No pudimos activar tu cuenta"
          description="El link de activación es inválido, venció o ya fue usado. Probá iniciar sesión por si tu cuenta ya está activa."
          action={<AppButton label="Volver a iniciar sesión" onPress={goToLogin} />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
});
