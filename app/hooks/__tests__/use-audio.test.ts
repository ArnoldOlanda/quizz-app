import { AppState } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { useIsFocused } from 'expo-router';

import { playSfx, startMusic, stopMusic } from '../../lib/audio';
import { useAudioSettingsStore } from '../../stores/audio-settings.store';
import { playSoundEffect, useBackgroundMusic } from '../use-audio';

jest.mock('expo-router', () => ({ useIsFocused: jest.fn() }));
jest.mock('../../lib/audio', () => ({
  startMusic: jest.fn(),
  stopMusic: jest.fn(),
  playSfx: jest.fn(),
}));
jest.mock('../../lib/audio-settings-storage');

const mockedFocused = jest.mocked(useIsFocused);
const mockedStart = jest.mocked(startMusic);
const mockedStop = jest.mocked(stopMusic);
const mockedSfx = jest.mocked(playSfx);

describe('useBackgroundMusic', () => {
  let appStateListener: (state: string) => void;

  beforeEach(() => {
    jest.clearAllMocks();
    mockedFocused.mockReturnValue(true);
    useAudioSettingsStore.setState({
      musicEnabled: true,
      sfxEnabled: true,
      hydrated: true,
    });
    (AppState as unknown as { currentState: string }).currentState = 'active';
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _type: string,
      listener: (state: string) => void
    ) => {
      appStateListener = listener;
      return { remove: jest.fn() };
    }) as never);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('plays the track while the screen is focused and the music is on', () => {
    renderHook(() => useBackgroundMusic('lobby'));

    expect(mockedStart).toHaveBeenCalledWith('lobby');
  });

  it('plays nothing without a track', () => {
    renderHook(() => useBackgroundMusic(null));

    expect(mockedStart).not.toHaveBeenCalled();
  });

  it('plays nothing when the player turned the music off', () => {
    useAudioSettingsStore.setState({ musicEnabled: false });

    renderHook(() => useBackgroundMusic('lobby'));

    expect(mockedStart).not.toHaveBeenCalled();
  });

  it('waits until the stored settings were read', () => {
    useAudioSettingsStore.setState({ hydrated: false });

    renderHook(() => useBackgroundMusic('lobby'));

    expect(mockedStart).not.toHaveBeenCalled();
  });

  it('plays nothing while another screen is on top', () => {
    mockedFocused.mockReturnValue(false);

    renderHook(() => useBackgroundMusic('lobby'));

    expect(mockedStart).not.toHaveBeenCalled();
  });

  it('stops when the screen unmounts', () => {
    const { unmount } = renderHook(() => useBackgroundMusic('lobby'));

    unmount();

    expect(mockedStop).toHaveBeenCalledTimes(1);
  });

  it('stops as soon as the player turns the music off', () => {
    renderHook(() => useBackgroundMusic('question'));

    act(() => {
      useAudioSettingsStore.setState({ musicEnabled: false });
    });

    expect(mockedStop).toHaveBeenCalledTimes(1);
  });

  it('stops when the app goes to the background and resumes on return', () => {
    renderHook(() => useBackgroundMusic('question'));
    mockedStart.mockClear();

    act(() => appStateListener('background'));
    expect(mockedStop).toHaveBeenCalledTimes(1);

    act(() => appStateListener('active'));
    expect(mockedStart).toHaveBeenCalledWith('question');
  });
});

describe('playSoundEffect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAudioSettingsStore.setState({ sfxEnabled: true });
  });

  it('plays the effect when effects are on', () => {
    playSoundEffect('tick');

    expect(mockedSfx).toHaveBeenCalledWith('tick');
  });

  it('plays nothing when the player turned the effects off', () => {
    useAudioSettingsStore.setState({ sfxEnabled: false });

    playSoundEffect('tick');

    expect(mockedSfx).not.toHaveBeenCalled();
  });
});
