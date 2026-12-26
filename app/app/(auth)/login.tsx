import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { loginSchema, type LoginFormData } from '@/schemas/auth';
import { useLogin } from '@/hooks/use-auth';
import { getErrorMessage } from '@/lib';
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';
import { AppButton } from '@/components/ui/app-button';
import { PasswordField } from '@/components/ui/password-field';
import { ScreenHeader } from '@/components/ui/screen-header';
import { StatusNote } from '@/components/ui/status-note';
import { TextField } from '@/components/ui/text-field';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';

/**
 * Login — "Mesa de ronda".
 *
 * The screen keeps every rule it stated before: the two fields, the zod
 * messages, the login mutation and the two links to the forgot-password and
 * the register screens. Only the presentation moves to the design system: a
 * compact header, the shared fields, the written API failure and the shared
 * action.
 *
 * The amber accent stays out of this screen: it is not live-round state.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const loginMutation = useLogin();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = (data: LoginFormData) => {
    loginMutation.mutate(data);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        testID="login-header"
        title="Iniciar Sesión"
        subtitle="Ingresa a tu cuenta"
      />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          testID="login-scroll"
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

          <View style={styles.forgotRow}>
            <Link href="/(auth)/forgot-password" asChild>
              <Text style={styles.linkText}>¿Olvidaste tu contraseña?</Text>
            </Link>
          </View>

          {loginMutation.error ? (
            <StatusNote
              testID="login-api-error"
              message={getErrorMessage(loginMutation.error)}
            />
          ) : null}

          <AppButton
            label="Iniciar Sesión"
            fullWidth
            loading={loginMutation.isPending}
            onPress={handleSubmit(onSubmit)}
          />

          <GoogleSignInButton />

          <View style={styles.footer}>
            <Text style={styles.footerText}>¿No tienes cuenta? </Text>

            <Link href="/(auth)/register" asChild>
              <Text style={styles.linkText}>Registrate</Text>
            </Link>
          </View>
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
  forgotRow: {
    alignSelf: 'flex-end',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  footerText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
  linkText: {
    color: colors.text,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
    textDecorationLine: 'underline',
  },
});
