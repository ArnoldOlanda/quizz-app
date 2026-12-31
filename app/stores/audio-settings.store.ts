import { create } from 'zustand';

import { audioSettingsStorage } from '../lib/audio-settings-storage';

/**
 * Whether this player hears the music and the effects. The choice is local to
 * the device: the host does not control it and nothing is sent over the socket.
 */
interface AudioSettingsState {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  /** The stored choice was read (or there was none); playback may start. */
  hydrated: boolean;
  setMusicEnabled: (enabled: boolean) => void;
  setSfxEnabled: (enabled: boolean) => void;
  hydrate: () => Promise<void>;
}

export const useAudioSettingsStore = create<AudioSettingsState>((set, get) => {
  const persist = () => {
    const { musicEnabled, sfxEnabled } = get();
    // A failed write only loses the choice on the next launch.
    audioSettingsStorage.save({ musicEnabled, sfxEnabled }).catch(() => {});
  };

  return {
    musicEnabled: true,
    sfxEnabled: true,
    hydrated: false,

    setMusicEnabled: (musicEnabled) => {
      set({ musicEnabled });
      persist();
    },

    setSfxEnabled: (sfxEnabled) => {
      set({ sfxEnabled });
      persist();
    },

    hydrate: async () => {
      try {
        const stored = await audioSettingsStorage.load();
        set({ ...stored, hydrated: true });
      } catch {
        set({ hydrated: true });
      }
    },
  };
});
