import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

/*
 * The sound of a game: one looping music track at a time and short effects.
 *
 * Audio is decoration, so nothing here may break a game: every call swallows
 * the errors of the native player instead of throwing into a screen.
 */

const MUSIC_SOURCES = {
  lobby: require('../assets/audio/music/lobby.ogg'),
  question: require('../assets/audio/music/question.ogg'),
} as const;

const SFX_SOURCES = {
  answerLocked: require('../assets/audio/sfx/answer-locked.ogg'),
  questionStart: require('../assets/audio/sfx/question-start.ogg'),
  tick: require('../assets/audio/sfx/tick.ogg'),
  gameEnd: require('../assets/audio/sfx/game-end.ogg'),
} as const;

export type MusicTrack = keyof typeof MUSIC_SOURCES;
export type SfxName = keyof typeof SFX_SOURCES;

/** Music sits under the effects and the voices of the room. */
const MUSIC_VOLUME = 0.35;

let currentMusic: { track: MusicTrack; player: AudioPlayer } | null = null;
const sfxPlayers = new Map<SfxName, AudioPlayer>();

/** Mix with whatever the person is already listening to instead of cutting it. */
export async function configureAudio(): Promise<void> {
  try {
    await setAudioModeAsync({
      playsInSilentMode: false,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
    });
  } catch {
    // The default audio mode still plays sound.
  }
}

/**
 * Frees a player made with createAudioPlayer. These are not released on their
 * own: remove() only takes the player out of the audio module, release() frees
 * the native object. Each step is separate so one failing never skips the other.
 */
function disposePlayer(player: AudioPlayer): void {
  try {
    player.pause();
  } catch {
    // The player is already gone.
  }
  try {
    player.remove();
  } catch {
    // The player is already gone.
  }
  try {
    player.release();
  } catch {
    // The player is already gone.
  }
}

export function startMusic(track: MusicTrack): void {
  if (currentMusic?.track === track) {
    return;
  }
  stopMusic();

  try {
    const player = createAudioPlayer(MUSIC_SOURCES[track]);
    player.loop = true;
    player.volume = MUSIC_VOLUME;
    player.play();
    currentMusic = { track, player };
  } catch {
    currentMusic = null;
  }
}

export function stopMusic(): void {
  if (!currentMusic) {
    return;
  }
  const { player } = currentMusic;
  currentMusic = null;
  disposePlayer(player);
}

/** Short effects keep one player each, rewound every time they play again. */
export function playSfx(name: SfxName): void {
  try {
    const existing = sfxPlayers.get(name);
    if (existing) {
      void existing
        .seekTo(0)
        .then(() => existing.play())
        .catch(() => {});
      return;
    }

    const player = createAudioPlayer(SFX_SOURCES[name]);
    sfxPlayers.set(name, player);
    player.play();
  } catch {
    sfxPlayers.delete(name);
  }
}

/** Stops the music and releases every player, for example when the person signs out. */
export function releaseAudio(): void {
  stopMusic();
  for (const player of sfxPlayers.values()) {
    disposePlayer(player);
  }
  sfxPlayers.clear();
}
