import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { configureAudio, playSfx, releaseAudio, startMusic, stopMusic } from '../audio';

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}));

const mockedCreate = jest.mocked(createAudioPlayer);
const mockedSetMode = jest.mocked(setAudioModeAsync);

function fakePlayer() {
  return {
    loop: false,
    volume: 1,
    play: jest.fn(),
    pause: jest.fn(),
    remove: jest.fn(),
    release: jest.fn(),
    seekTo: jest.fn().mockResolvedValue(undefined),
  };
}

type FakePlayer = ReturnType<typeof fakePlayer>;

describe('audio engine', () => {
  let players: FakePlayer[];

  beforeEach(() => {
    jest.clearAllMocks();
    releaseAudio();
    players = [];
    mockedCreate.mockImplementation(() => {
      const player = fakePlayer();
      players.push(player);
      return player as never;
    });
  });

  describe('configureAudio', () => {
    it('mixes with the music the person already has playing', async () => {
      mockedSetMode.mockResolvedValueOnce();

      await configureAudio();

      expect(mockedSetMode).toHaveBeenCalledWith(
        expect.objectContaining({ interruptionMode: 'mixWithOthers' })
      );
    });

    it('does not throw when the audio mode cannot be set', async () => {
      mockedSetMode.mockRejectedValueOnce(new Error('no audio focus'));

      await expect(configureAudio()).resolves.toBeUndefined();
    });
  });

  describe('music', () => {
    it('plays the track in a loop at a background volume', () => {
      startMusic('lobby');

      expect(players).toHaveLength(1);
      expect(players[0].loop).toBe(true);
      expect(players[0].volume).toBeGreaterThan(0);
      expect(players[0].volume).toBeLessThan(1);
      expect(players[0].play).toHaveBeenCalledTimes(1);
    });

    it('does not restart the track that is already playing', () => {
      startMusic('lobby');
      startMusic('lobby');

      expect(players).toHaveLength(1);
      expect(players[0].play).toHaveBeenCalledTimes(1);
    });

    it('releases the previous track when another one starts', () => {
      startMusic('lobby');
      startMusic('question');

      expect(players).toHaveLength(2);
      expect(players[0].pause).toHaveBeenCalledTimes(1);
      expect(players[0].remove).toHaveBeenCalledTimes(1);
      expect(players[0].release).toHaveBeenCalledTimes(1);
      expect(players[1].play).toHaveBeenCalledTimes(1);
    });

    it('stops and releases the track, and stopping again does nothing', () => {
      startMusic('question');

      stopMusic();
      stopMusic();

      expect(players[0].pause).toHaveBeenCalledTimes(1);
      expect(players[0].remove).toHaveBeenCalledTimes(1);
      expect(players[0].release).toHaveBeenCalledTimes(1);
    });

    it('still releases the native player when remove() fails', () => {
      startMusic('lobby');
      players[0].remove.mockImplementation(() => {
        throw new Error('already removed');
      });

      expect(() => stopMusic()).not.toThrow();

      expect(players[0].release).toHaveBeenCalledTimes(1);
    });

    it('plays the track again after it was stopped', () => {
      startMusic('lobby');
      stopMusic();
      startMusic('lobby');

      expect(players).toHaveLength(2);
      expect(players[1].play).toHaveBeenCalledTimes(1);
    });

    it('never throws when the player cannot be created', () => {
      mockedCreate.mockImplementationOnce(() => {
        throw new Error('decoder failed');
      });

      expect(() => startMusic('lobby')).not.toThrow();
    });
  });

  describe('sound effects', () => {
    it('plays an effect the first time without rewinding', () => {
      playSfx('answerLocked');

      expect(players).toHaveLength(1);
      expect(players[0].play).toHaveBeenCalledTimes(1);
      expect(players[0].seekTo).not.toHaveBeenCalled();
    });

    it('reuses the player of an effect and rewinds it before playing again', async () => {
      playSfx('tick');
      playSfx('tick');
      await Promise.resolve();

      expect(players).toHaveLength(1);
      expect(players[0].seekTo).toHaveBeenCalledWith(0);
      expect(players[0].play).toHaveBeenCalledTimes(2);
    });

    it('keeps a separate player per effect', () => {
      playSfx('tick');
      playSfx('gameEnd');

      expect(players).toHaveLength(2);
    });

    it('releases the music and every effect player', () => {
      startMusic('lobby');
      playSfx('tick');
      playSfx('gameEnd');

      releaseAudio();

      for (const player of players) {
        expect(player.remove).toHaveBeenCalledTimes(1);
        expect(player.release).toHaveBeenCalledTimes(1);
      }
      playSfx('tick');
      expect(players).toHaveLength(4);
    });

    it('never throws when the effect cannot play', () => {
      mockedCreate.mockImplementationOnce(() => {
        throw new Error('decoder failed');
      });

      expect(() => playSfx('questionStart')).not.toThrow();
    });
  });
});
