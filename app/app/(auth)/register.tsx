import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { registerSchema, type RegisterFormData } from '@/schemas/auth';
import { useRegister } from '@/hooks/use-auth';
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
 * Register — "Mesa de ronda".
 *
 * The screen keeps every rule it stated before: the three fields, the zod
 * messages, the register mutation and the navigation to the verify-email
 * screen with the email param. Only the presentation moves to the design
 * system: a compact header, the shared fields, the written API failure and
 * the shared action.
 *
 * The amber accent stays out of this screen: it is not live-round state.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const registerMutation = useRegister();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = (data: RegisterFormData) => {
    registerMutation.mutate(data, {
      onSuccess: () => {
        router.push({
          pathname: '/(auth)/verify-email',
          params: { email: data.email },
        });
      },
    });
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        testID="register-header"
        title="Crear Cuenta"
        subtitle="Registrate para empezar"
      />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          testID="register-scroll"
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + spacing.xxl },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label="Nombre"
                placeholder="Tu nombre"
                autoCapitalize="words"
                autoComplete="name"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.name?.message}
              />
            )}
          />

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

          {registerMutation.error ? (
            <StatusNote
              testID="register-api-error"
              message={getErrorMessage(registerMutation.error)}
            />
          ) : null}

          <AppButton
            label="Registrarme"
            fullWidth
            loading={registerMutation.isPending}
            onPress={handleSubmit(onSubmit)}
          />

          <GoogleSignInButton />

          <View style={styles.footer}>
            <Text style={styles.footerText}>¿Ya tienes cuenta? </Text>

            <Link href="/(auth)/login" asChild>
              <Text style={styles.linkText}>Iniciá sesión</Text>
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
