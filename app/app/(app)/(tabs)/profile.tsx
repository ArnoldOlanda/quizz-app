import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';

import { useAuthStore } from '@/stores/auth.store';
import { useMyStatistics } from '@/services/answer.service';
import { useUploadAvatar } from '@/services/user.service';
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

/** "1,4 s" from milliseconds, with the decimal comma of the audience. */
function formatSeconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(1).replace('.', ',')} s`;
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.figure}>
      <Text style={styles.figureValue}>{value}</Text>
      <Text style={styles.figureLabel}>{label}</Text>
    </View>
  );
}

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
  const { data: stats, isLoading, isError, refetch } = useMyStatistics();

  const name = user?.name ?? 'Usuario';
  const email = user?.email ?? '';
  const initial = user?.name?.charAt(0).toUpperCase() ?? '?';

  const upload = useUploadAvatar();
  const [uploadFailed, setUploadFailed] = useState(false);

  const changePhoto = async () => {
    if (upload.isPending) {
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    const asset = picked.canceled ? null : picked.assets?.[0];

    if (!asset) {
      return;
    }

    setUploadFailed(false);
    upload.mutate(
      { uri: asset.uri, mimeType: asset.mimeType, fileName: asset.fileName },
      { onError: () => setUploadFailed(true) }
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Perfil" subtitle={name} />

      <View style={styles.content}>
        <Surface tone="raised" style={styles.identity}>
          <View style={styles.avatar}>
            {user?.avatar ? (
              <Image
                testID="profile-avatar-image"
                source={{ uri: user.avatar }}
                style={styles.avatarImage}
                contentFit="cover"
              />
            ) : (
              <Text style={styles.avatarText}>{initial}</Text>
            )}
          </View>

          <View style={styles.identityText}>
            <Text style={styles.email}>{email}</Text>
            <AppButton
              label={upload.isPending ? 'Subiendo foto...' : 'Cambiar foto'}
              variant="secondary"
              size="small"
              onPress={() => {
                void changePhoto();
              }}
            />
            {uploadFailed ? (
              <Text style={styles.uploadError}>No pudimos subir la foto.</Text>
            ) : null}
          </View>
        </Surface>

        <Surface testID="profile-statistics" style={styles.stats}>
          <Text style={styles.upcomingTitle}>Tus estadísticas</Text>

          {isLoading ? (
            <View style={styles.statsState}>
              <ActivityIndicator color={colors.text} />
              <Text style={styles.upcomingText}>Cargando estadísticas...</Text>
            </View>
          ) : isError || !stats ? (
            <View style={styles.statsState}>
              <Text style={styles.upcomingText}>
                No pudimos cargar tus estadísticas.
              </Text>
              <AppButton
                label="Reintentar"
                variant="secondary"
                size="small"
                onPress={() => {
                  void refetch();
                }}
              />
            </View>
          ) : stats.totalGames === 0 ? (
            <Text style={styles.upcomingText}>
              Todavía no jugaste ninguna partida.
            </Text>
          ) : (
            <View style={styles.figures}>
              <Figure value={String(stats.totalGames)} label="Partidas" />
              <Figure value={`${Math.round(stats.accuracy)} %`} label="Precisión" />
              <Figure value={String(stats.averageScore)} label="Puntaje promedio" />
              <Figure
                value={formatSeconds(stats.averageResponseTime)}
                label="Tiempo promedio"
              />
            </View>
          )}
        </Surface>

        <AppButton
          label="Historial de partidas"
          variant="secondary"
          fullWidth
          onPress={() => {
            router.push('/(app)/game/history');
          }}
        />

        <Surface style={styles.upcoming}>
          <Text style={styles.upcomingTitle}>Próximamente</Text>

          <Text style={styles.upcomingText}>
            Configuración y más.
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
    overflow: 'hidden',
    width: 56,
  },
  avatarImage: {
    height: '100%',
    width: '100%',
  },
  identityText: {
    flexShrink: 1,
    gap: spacing.sm,
  },
  uploadError: {
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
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
  stats: {
    gap: spacing.md,
  },
  statsState: {
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  figures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  figure: {
    gap: spacing.xs,
    minWidth: '40%',
  },
  figureValue: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontSize: fontSizes.title,
    fontWeight: fontWeights.semibold,
  },
  figureLabel: {
    color: colors.textMuted,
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
