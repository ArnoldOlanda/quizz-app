import * as SecureStore from 'expo-secure-store';

import { audioSettingsStorage } from '../audio-settings-storage';

jest.mock('expo-secure-store');

const mockedSecureStore = jest.mocked(SecureStore);

describe('audioSettingsStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('saves the settings as JSON under the audio_settings key', async () => {
    mockedSecureStore.setItemAsync.mockResolvedValueOnce();

    await audioSettingsStorage.save({ musicEnabled: false, sfxEnabled: true });

    expect(mockedSecureStore.setItemAsync).toHaveBeenCalledWith(
      'audio_settings',
      JSON.stringify({ musicEnabled: false, sfxEnabled: true })
    );
  });

  it('loads the saved settings', async () => {
    mockedSecureStore.getItemAsync.mockResolvedValueOnce(
      JSON.stringify({ musicEnabled: false, sfxEnabled: true })
    );

    await expect(audioSettingsStorage.load()).resolves.toEqual({
      musicEnabled: false,
      sfxEnabled: true,
    });
  });

  it('returns null when nothing is stored', async () => {
    mockedSecureStore.getItemAsync.mockResolvedValueOnce(null);

    await expect(audioSettingsStorage.load()).resolves.toBeNull();
  });

  it('returns null when the stored value is not valid JSON', async () => {
    mockedSecureStore.getItemAsync.mockResolvedValueOnce('{not json');

    await expect(audioSettingsStorage.load()).resolves.toBeNull();
  });

  it('keeps only the boolean fields it knows', async () => {
    mockedSecureStore.getItemAsync.mockResolvedValueOnce(
      JSON.stringify({ musicEnabled: 'no', sfxEnabled: false, extra: 1 })
    );

    await expect(audioSettingsStorage.load()).resolves.toEqual({
      sfxEnabled: false,
    });
  });
});
