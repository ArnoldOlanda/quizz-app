import * as SecureStore from 'expo-secure-store';

const AUDIO_SETTINGS_KEY = 'audio_settings';

export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
}

/**
 * The audio preferences of this device. They are not a secret, but the app
 * already ships expo-secure-store, so they reuse it instead of adding a native
 * module just for two booleans.
 */
export const audioSettingsStorage = {
  async load(): Promise<Partial<AudioSettings> | null> {
    const raw = await SecureStore.getItemAsync(AUDIO_SETTINGS_KEY);
    if (raw === null) {
      return null;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }

    const { musicEnabled, sfxEnabled } = parsed as Record<string, unknown>;
    const settings: Partial<AudioSettings> = {};
    if (typeof musicEnabled === 'boolean') {
      settings.musicEnabled = musicEnabled;
    }
    if (typeof sfxEnabled === 'boolean') {
      settings.sfxEnabled = sfxEnabled;
    }
    return settings;
  },

  async save(settings: AudioSettings): Promise<void> {
    await SecureStore.setItemAsync(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  },
};
