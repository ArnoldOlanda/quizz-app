import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';

import { playSfx, startMusic, stopMusic, type MusicTrack, type SfxName } from '../lib/audio';
import { useAudioSettingsStore } from '../stores/audio-settings.store';

/** Whether the app is in the foreground; music must not play from the background. */
function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
    });
    return () => subscription.remove();
  }, []);

  return active;
}

/**
 * Plays `track` while this screen is the one in front, the app is in the
 * foreground and the player has the music on. Screens stay mounted under the
 * next one in the stack, so focus, not mounting, decides who owns the music.
 */
export function useBackgroundMusic(track: MusicTrack | null): void {
  const musicEnabled = useAudioSettingsStore((s) => s.musicEnabled);
  const hydrated = useAudioSettingsStore((s) => s.hydrated);
  const focused = useIsFocused();
  const appActive = useAppActive();

  const shouldPlay = track !== null && musicEnabled && hydrated && focused && appActive;

  useEffect(() => {
    if (!shouldPlay || track === null) {
      return;
    }
    startMusic(track);
    return () => stopMusic();
  }, [shouldPlay, track]);
}

/** Plays an effect unless the player turned effects off. Safe outside React. */
export function playSoundEffect(name: SfxName): void {
  if (useAudioSettingsStore.getState().sfxEnabled) {
    playSfx(name);
  }
}
