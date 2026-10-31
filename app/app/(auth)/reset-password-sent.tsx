import { useLocalSearchParams, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/app-button';
import { EmptyState } from '@/components/ui/empty-state';
import { colors, fontWeights, spacing } from '@/constants/design-system';

/**
 * Reset password sent — "Mesa de ronda".
 *
 * The screen keeps its copy and its destination: it tells the player that
 * the email is on its way and offers the way back to the login screen.
 *
 * Only the presentation moves to the design system: the state is an empty
 * state on the canvas, the copy is one description with the address
 * emphasized in the primary text color, and the action is the shared button.
 * The legacy email bubble is gone: an empty state carries no icon bubble.
 *
 * The amber accent stays out of this screen: it is not live-round state.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export default function ResetPasswordSentScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <View
        testID="reset-password-sent-centered"
        style={[
          styles.centered,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
      >
        <EmptyState
          testID="reset-password-sent"
          title="Revisá tu email"
          description={
            <>
              Te enviamos un correo a{'\n'}
              <Text style={styles.email}>{email}</Text>
              {'\n\n'}
              Abrí el email y hacé click en el link para restablecer tu
              contraseña.
            </>
          }
          action={
            <AppButton
              label="Volver al login"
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
  email: {
    color: colors.text,
    fontWeight: fontWeights.semibold,
  },
});
