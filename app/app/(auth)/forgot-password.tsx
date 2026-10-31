import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { forgotPasswordSchema, type ForgotPasswordFormData } from '@/schemas/auth';
import { useForgotPassword } from '@/hooks/use-auth';
import { getErrorMessage } from '@/lib';
import { AppButton } from '@/components/ui/app-button';
import { ScreenHeader } from '@/components/ui/screen-header';
import { StatusNote } from '@/components/ui/status-note';
import { TextField } from '@/components/ui/text-field';
import { colors, spacing } from '@/constants/design-system';

/**
 * Forgot password — "Mesa de ronda".
 *
 * The screen keeps every rule it stated before: the email field, the zod
 * message, the forgot-password mutation and the navigation to the
 * reset-password-sent screen with the email param. The back action still
 * returns to the previous screen.
 *
 * Only the presentation moves to the design system: a compact header, the
 * shared field, the written API failure and the shared actions. The arrow of
 * the legacy link is now an icon from the shared icon set, and the words stay.
 *
 * The amber accent stays out of this screen: it is not live-round state.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const forgotPasswordMutation = useForgotPassword();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = (data: ForgotPasswordFormData) => {
    forgotPasswordMutation.mutate(data, {
      onSuccess: () => {
        router.push({
          pathname: '/(auth)/reset-password-sent',
          params: { email: data.email },
        });
      },
    });
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        testID="forgot-password-header"
        title="Recuperar Contraseña"
        subtitle="Ingresá tu email y te enviaremos un link para restablecer tu contraseña"
      />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          testID="forgot-password-scroll"
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + spacing.xxl },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label="Email"
                placeholder="tu@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.email?.message}
              />
            )}
          />

          {forgotPasswordMutation.error ? (
            <StatusNote
              testID="forgot-password-api-error"
              message={getErrorMessage(forgotPasswordMutation.error)}
            />
          ) : null}

          <AppButton
            label="Enviar link"
            fullWidth
            loading={forgotPasswordMutation.isPending}
            onPress={handleSubmit(onSubmit)}
          />

          <AppButton
            label="Volver al login"
            variant="ghost"
            trailingIcon="arrow-back"
            onPress={() => router.back()}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  keyboard: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.xl,
  },
});
