import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/app-button';
import { EmptyState } from '@/components/ui/empty-state';
import { colors, spacing } from '@/constants/design-system';

/**
 * Reset password success — "Mesa de ronda".
 *
 * The screen keeps its copy and its destination: it announces that the
 * password was changed and sends the player to the login screen.
 *
 * Only the presentation moves to the design system: the state is an empty
 * state on the canvas and the action is the shared button. The legacy check
 * bubble is gone: an empty state carries no icon bubble.
 *
 * The amber accent stays out of this screen: it is not live-round state.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export default function ResetPasswordSuccessScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <View
        testID="reset-password-success-centered"
        style={[
          styles.centered,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
      >
        <EmptyState
          testID="reset-password-success"
          title="Contraseña Actualizada"
          description="Tu contraseña fue restablecida exitosamente. Ya puedes iniciar sesión con tu nueva contraseña."
          action={
            <AppButton
              label="Iniciar Sesión"
              onPress={() => router.push('/(auth)/login')}
            />
          }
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
});
