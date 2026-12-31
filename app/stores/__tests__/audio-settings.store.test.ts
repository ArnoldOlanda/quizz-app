import { audioSettingsStorage } from '../../lib/audio-settings-storage';
import { useAudioSettingsStore } from '../audio-settings.store';

jest.mock('../../lib/audio-settings-storage');

const mockedStorage = jest.mocked(audioSettingsStorage);

/**
 * Each player decides locally whether they hear the music and the effects;
 * nothing about it travels over the socket.
 */
describe('useAudioSettingsStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedStorage.save.mockResolvedValue();
    useAudioSettingsStore.setState({
      musicEnabled: true,
      sfxEnabled: true,
      hydrated: false,
    });
  });

  it('starts with music and effects on', () => {
    const state = useAudioSettingsStore.getState();

    expect(state.musicEnabled).toBe(true);
    expect(state.sfxEnabled).toBe(true);
    expect(state.hydrated).toBe(false);
  });

  it('turns the music off and persists both settings', () => {
    useAudioSettingsStore.getState().setMusicEnabled(false);

    expect(useAudioSettingsStore.getState().musicEnabled).toBe(false);
    expect(mockedStorage.save).toHaveBeenCalledWith({
      musicEnabled: false,
      sfxEnabled: true,
    });
  });

  it('turns the effects off without touching the music', () => {
    useAudioSettingsStore.getState().setSfxEnabled(false);

    const state = useAudioSettingsStore.getState();
    expect(state.sfxEnabled).toBe(false);
    expect(state.musicEnabled).toBe(true);
    expect(mockedStorage.save).toHaveBeenCalledWith({
      musicEnabled: true,
      sfxEnabled: false,
    });
  });

  it('hydrates from the stored settings', async () => {
    mockedStorage.load.mockResolvedValueOnce({ musicEnabled: false });

    await useAudioSettingsStore.getState().hydrate();

    const state = useAudioSettingsStore.getState();
    expect(state.musicEnabled).toBe(false);
    expect(state.sfxEnabled).toBe(true);
    expect(state.hydrated).toBe(true);
  });

  it('keeps the defaults when nothing is stored', async () => {
    mockedStorage.load.mockResolvedValueOnce(null);

    await useAudioSettingsStore.getState().hydrate();

    const state = useAudioSettingsStore.getState();
    expect(state.musicEnabled).toBe(true);
    expect(state.sfxEnabled).toBe(true);
    expect(state.hydrated).toBe(true);
  });

  it('keeps the defaults and still hydrates when reading fails', async () => {
    mockedStorage.load.mockRejectedValueOnce(new Error('keystore locked'));

    await useAudioSettingsStore.getState().hydrate();

    const state = useAudioSettingsStore.getState();
    expect(state.musicEnabled).toBe(true);
    expect(state.hydrated).toBe(true);
  });

  it('does not throw when saving fails', () => {
    mockedStorage.save.mockRejectedValueOnce(new Error('disk full'));

    expect(() => useAudioSettingsStore.getState().setMusicEnabled(false)).not.toThrow();
    expect(useAudioSettingsStore.getState().musicEnabled).toBe(false);
  });
});
