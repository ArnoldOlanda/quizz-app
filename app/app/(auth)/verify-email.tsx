import { useLocalSearchParams, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useResendVerificationEmail } from '@/hooks/use-auth';
import { AppButton } from '@/components/ui/app-button';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusNote } from '@/components/ui/status-note';
import { colors, fontWeights, spacing } from '@/constants/design-system';

/**
 * Verify email — "Mesa de ronda".
 *
 * The screen keeps its copy, its destination and its resend action: the
 * address still comes from the route params, the resend still fires only
 * when there is an address, and the resend still reports its outcome in
 * writing.
 *
 * Only the presentation moves to the design system: the state is an empty
 * state on the canvas, the copy is one description with the address
 * emphasized in the primary text color, the outcome is the shared written
 * note and the two actions are the shared button. The legacy mail bubble is
 * gone and the legacy check glyph is gone: the written sign is the words.
 *
 * The amber accent stays out of this screen: it is not live-round state.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export default function VerifyEmailScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const insets = useSafeAreaInsets();
  const resendMutation = useResendVerificationEmail();

  const handleResend = () => {
    if (email) {
      resendMutation.mutate(email);
    }
  };

  return (
    <View style={styles.container}>
      <View
        testID="verify-email-centered"
        style={[
          styles.centered,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
      >
        <EmptyState
          testID="verify-email"
          style={styles.state}
          title="Verificá tu email"
          description={
            <>
              Te enviamos un correo a{'\n'}
              <Text style={styles.email}>{email}</Text>
              {'\n\n'}
              Abrí el correo y hacé click en el link para activar tu cuenta.
            </>
          }
          note={
            resendMutation.isSuccess ? (
              <StatusNote
                testID="verify-email-resend-success"
                tone="success"
                message="Email reenviado correctamente"
              />
            ) : resendMutation.error ? (
              <StatusNote
                testID="verify-email-resend-error"
                message="Error al reenviar el email. Intenta de nuevo."
              />
            ) : null
          }
          action={
            <View testID="verify-email-actions" style={styles.actions}>
              <AppButton
                label="Reenviar email"
                fullWidth
                loading={resendMutation.isPending}
                onPress={handleResend}
              />
              <AppButton
                label="Volver al login"
                variant="ghost"
                onPress={() => router.push('/(auth)/login')}
              />
            </View>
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
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  state: {
    alignItems: 'stretch',
  },
  email: {
    color: colors.text,
    fontWeight: fontWeights.semibold,
  },
  actions: {
    width: '100%',
    gap: spacing.md,
  },
});
