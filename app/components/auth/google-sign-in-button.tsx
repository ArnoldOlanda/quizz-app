import { StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { AppButton } from '@/components/ui/app-button';
import { StatusNote } from '@/components/ui/status-note';
import { useGoogleLogin } from '@/hooks/use-google-login';
import { getErrorMessage } from '@/lib';
import { isGoogleSignInConfigured } from '@/lib/google-signin';
import { spacing } from '@/constants/design-system';

/**
 * "Continuar con Google" action shared by the login and register screens.
 * Google proves the email, so the account is created or opened already active.
 * A closed picker shows nothing; a failure is written below the action.
 */
export function GoogleSignInButton() {
  const googleLogin = useGoogleLogin();
  const [unavailable, setUnavailable] = useState(false);

  const onPress = () => {
    if (!isGoogleSignInConfigured()) {
      setUnavailable(true);
      return;
    }
    setUnavailable(false);
    googleLogin.mutate();
  };

  return (
    <View style={styles.container}>
      <AppButton
        label="Continuar con Google"
        variant="secondary"
        icon="logo-google"
        fullWidth
        loading={googleLogin.isPending}
        onPress={onPress}
        testID="google-sign-in-button"
      />

      {unavailable ? (
        <StatusNote
          testID="google-sign-in-unavailable"
          message="El ingreso con Google no está disponible en esta versión."
        />
      ) : null}

      {googleLogin.error ? (
        <StatusNote
          testID="google-sign-in-error"
          message={getErrorMessage(googleLogin.error)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
});
