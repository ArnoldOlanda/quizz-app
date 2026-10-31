import { StyleSheet, Text, View } from 'react-native';

import { useAuthStore } from '@/stores/auth.store';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';
import { AppButton } from '@/components/ui/app-button';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Surface } from '@/components/ui/surface';

/**
 * Profile tab of the "Mesa de ronda" direction.
 *
 * The screen is a quiet account sheet: the identity first, the features that
 * are not here yet in the middle, and the way out at the bottom. Depth comes
 * from a lightness step, never from a resting shadow, and the amber accent
 * stays out of it: the accent belongs to the live round.
 */
export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const name = user?.name ?? 'Usuario';
  const email = user?.email ?? '';
  const initial = user?.name?.charAt(0).toUpperCase() ?? '?';

  return (
    <View style={styles.container}>
      <ScreenHeader title="Perfil" subtitle={name} />

      <View style={styles.content}>
        <Surface tone="raised" style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <Text style={styles.email}>{email}</Text>
        </Surface>

        <Surface style={styles.upcoming}>
          <Text style={styles.upcomingTitle}>Próximamente</Text>

          <Text style={styles.upcomingText}>
            Historial de partidas, estadísticas, configuración y más.
          </Text>
        </Surface>
      </View>

      <View style={styles.footer}>
        <AppButton
          label="Cerrar sesión"
          variant="danger"
          fullWidth
          onPress={() => {
            void logout();
          }}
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
  content: {
    flex: 1,
    gap: spacing.lg,
    padding: spacing.lg,
  },
  identity: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  avatarText: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontSize: fontSizes.heading,
    fontWeight: fontWeights.semibold,
  },
  email: {
    color: colors.textMuted,
    flexShrink: 1,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
  },
  upcoming: {
    gap: spacing.sm,
  },
  upcomingTitle: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontSize: fontSizes.heading,
    fontWeight: fontWeights.semibold,
  },
  upcomingText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
  },
  footer: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    padding: spacing.lg,
  },
});
