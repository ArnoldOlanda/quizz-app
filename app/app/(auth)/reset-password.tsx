import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resetPasswordSchema, type ResetPasswordFormData } from '@/schemas/auth';
import { useResetPassword, useValidateResetToken } from '@/hooks/use-auth';
import { getErrorMessage } from '@/lib';
import { AppButton } from '@/components/ui/app-button';
import { EmptyState } from '@/components/ui/empty-state';
import { PasswordField } from '@/components/ui/password-field';
import { ScreenHeader } from '@/components/ui/screen-header';
import { StatusNote } from '@/components/ui/status-note';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';

/**
 * Reset password — "Mesa de ronda".
 *
 * The screen keeps its three states: the token validation, the invalid token
 * and the reset form. The token still comes from the route params, the
 * validation call is unchanged, the zod messages are unchanged and the reset
 * still lands on the success screen.
 *
 * Only the presentation moves to the design system: the validation state is a
 * written readout, the invalid token is an empty state with a written reason
 * and a recovery action, and the form uses the shared header, the shared
 * password field, the written API failure and the shared action. The legacy
 * error glyph is gone: the meaning is in the words.
 *
 * The amber accent stays out of this screen: it is not live-round state.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const insets = useSafeAreaInsets();
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);

  const validateTokenMutation = useValidateResetToken();
  const resetPasswordMutation = useResetPassword();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: token || '',
      password: '',
    },
  });

  useEffect(() => {
    if (token) {
      validateTokenMutation.mutate(token, {
        onSuccess: (isValid) => setTokenValid(isValid),
        onError: () => setTokenValid(false),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const onSubmit = (data: ResetPasswordFormData) => {
    resetPasswordMutation.mutate(data, {
      onSuccess: () => {
        router.push('/(auth)/reset-password-success');
      },
    });
  };

  if (tokenValid === null) {
    return (
      <View style={styles.container}>
        <View
          style={[
            styles.centered,
            { paddingTop: insets.top, paddingBottom: insets.bottom },
          ]}
          testID="reset-password-validating"
        >
          <ActivityIndicator size="large" color={colors.textMuted} />
          <Text style={styles.loadingText}>Validando token...</Text>
        </View>
      </View>
    );
  }

  if (!tokenValid) {
    return (
      <View style={styles.container}>
        <View
          testID="reset-password-invalid-centered"
          style={[
            styles.centered,
            { paddingTop: insets.top, paddingBottom: insets.bottom },
          ]}
        >
          <EmptyState
            testID="reset-password-invalid"
            title="Token inválido"
            description="Este link de recuperación es inválido o ya fue usado. Solicitá uno nuevo."
            action={
              <AppButton
                label="Solicitar nuevo link"
                onPress={() => router.push('/(auth)/forgot-password')}
              />
            }
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        testID="reset-password-header"
        title="Nueva Contraseña"
        subtitle="Ingresá tu nueva contraseña"
      />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          testID="reset-password-scroll"
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + spacing.xxl },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <PasswordField
                label="Contraseña"
                placeholder="••••••••"
                autoCapitalize="none"
                autoComplete="password"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.password?.message}
              />
            )}
          />

          {resetPasswordMutation.error ? (
            <StatusNote
              testID="reset-password-api-error"
              message={getErrorMessage(resetPasswordMutation.error)}
            />
          ) : null}

          <AppButton
            label="Restablecer contraseña"
            fullWidth
            loading={resetPasswordMutation.isPending}
            onPress={handleSubmit(onSubmit)}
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
