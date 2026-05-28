import { useLocalSearchParams, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { useResendVerificationEmail } from '@/hooks/use-auth';

export default function VerifyEmailScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const resendMutation = useResendVerificationEmail();

  const handleResend = () => {
    if (email) {
      resendMutation.mutate(email);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.icon}>
          <Text style={styles.iconText}>✉️</Text>
        </View>

        <Text style={styles.title}>Verificá tu email</Text>
        <Text style={styles.description}>
          Te enviamos un correo a{'\n'}
          <Text style={styles.email}>{email}</Text>
        </Text>
        <Text style={styles.instructions}>
          Abrí el correo y hacé click en el link para activar tu cuenta.
        </Text>

        {resendMutation.isSuccess && (
          <Text style={styles.success}>
            ✓ Email reenviado correctamente
          </Text>
        )}

        {resendMutation.error && (
          <Text style={styles.error}>
            Error al reenviar el email. Intentá de nuevo.
          </Text>
        )}

        <Pressable
          style={[styles.button, resendMutation.isPending && styles.buttonDisabled]}
          onPress={handleResend}
          disabled={resendMutation.isPending}
        >
          {resendMutation.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Reenviar email</Text>
          )}
        </Pressable>

        <Pressable style={styles.link} onPress={() => router.push('/(auth)/login')}>
          <Text style={styles.linkText}>Volver al login</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    alignItems: 'center',
  },
  icon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  iconText: {
    fontSize: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
  email: {
    fontWeight: '600',
    color: '#333',
  },
  instructions: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
  },
  success: {
    fontSize: 14,
    color: '#10b981',
    textAlign: 'center',
    padding: 12,
    backgroundColor: '#d1fae5',
    borderRadius: 8,
    marginBottom: 16,
    width: '100%',
  },
  error: {
    fontSize: 14,
    color: '#ef4444',
    textAlign: 'center',
    padding: 12,
    backgroundColor: '#fee',
    borderRadius: 8,
    marginBottom: 16,
    width: '100%',
  },
  button: {
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  link: {
    padding: 8,
  },
  linkText: {
    color: '#0a7ea4',
    fontSize: 14,
    fontWeight: '600',
  },
});
