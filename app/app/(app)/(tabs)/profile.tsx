import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';

import { useAuthStore } from '@/stores/auth.store';
import { useAudioSettingsStore } from '@/stores/audio-settings.store';
import { useMyStatistics } from '@/services/answer.service';
import { useUploadAvatar } from '@/services/user.service';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';
import { AppButton } from '@/components/ui/app-button';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Surface } from '@/components/ui/surface';

const AVATAR_SIZE = 112;
const EDIT_SIZE = 36;

/** "1,4 s" from milliseconds, with the decimal comma of the audience. */
function formatSeconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(1).replace('.', ',')} s`;
}

function SoundRow({
  testID,
  label,
  value,
  onValueChange,
}: {
  testID: string;
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.soundRow}>
      <Text style={styles.soundLabel}>{label}</Text>
      <Switch
        testID={testID}
        accessibilityRole="switch"
        accessibilityLabel={label}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.accent }}
        thumbColor={colors.text}
        ios_backgroundColor={colors.border}
      />
    </View>
  );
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

  const musicEnabled = useAudioSettingsStore((s) => s.musicEnabled);
  const sfxEnabled = useAudioSettingsStore((s) => s.sfxEnabled);
  const setMusicEnabled = useAudioSettingsStore((s) => s.setMusicEnabled);
  const setSfxEnabled = useAudioSettingsStore((s) => s.setSfxEnabled);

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
          <View style={styles.avatarFrame}>
            <View testID="profile-avatar" style={styles.avatar}>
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

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                upload.isPending ? 'Subiendo foto...' : 'Cambiar foto'
              }
              accessibilityState={{ disabled: upload.isPending }}
              hitSlop={8}
              style={styles.editButton}
              onPress={() => {
                void changePhoto();
              }}
            >
              {upload.isPending ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Ionicons
                  testID="profile-avatar-edit-icon"
                  name="pencil"
                  size={16}
                  color={colors.text}
                />
              )}
            </Pressable>
          </View>

          {upload.isPending ? (
            <Text style={styles.uploadNote}>Subiendo foto...</Text>
          ) : null}
          {uploadFailed ? (
            <Text style={styles.uploadError}>No pudimos subir la foto.</Text>
          ) : null}

          <Text style={styles.email}>{email}</Text>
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

        <Surface testID="profile-audio" style={styles.upcoming}>
          <Text style={styles.upcomingTitle}>Sonido</Text>

          <SoundRow
            testID="profile-audio-music"
            label="Música de fondo"
            value={musicEnabled}
            onValueChange={setMusicEnabled}
          />
          <SoundRow
            testID="profile-audio-sfx"
            label="Efectos de sonido"
            value={sfxEnabled}
            onValueChange={setSfxEnabled}
          />
        </Surface>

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
    gap: spacing.md,
  },
  avatarFrame: {
    alignSelf: 'center',
    height: AVATAR_SIZE,
    width: AVATAR_SIZE,
  },
  avatar: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: AVATAR_SIZE / 2,
    borderWidth: 1,
    height: AVATAR_SIZE,
    justifyContent: 'center',
    overflow: 'hidden',
    width: AVATAR_SIZE,
  },
  avatarImage: {
    height: '100%',
    width: '100%',
  },
  avatarText: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontSize: fontSizes.title,
    fontWeight: fontWeights.semibold,
  },
  editButton: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: EDIT_SIZE / 2,
    borderWidth: 1,
    height: EDIT_SIZE,
    justifyContent: 'center',
    position: 'absolute',
    right: 0,
    top: 0,
    width: EDIT_SIZE,
  },
  uploadNote: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
  },
  uploadError: {
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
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
  soundRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  soundLabel: {
    color: colors.text,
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
