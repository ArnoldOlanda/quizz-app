// Shared fake socket — Jest hoists jest.mock above this declaration, but the
// factory only resolves the closure at call time, so `mockFakeSocket` is
// initialized before any test runs. The "mock" prefix is what tells Jest's
// hoist to allow this reference inside the factory.
const mockFakeSocket = {
  auth: undefined as { token?: string } | undefined,
  connected: false,
  connect: jest.fn(),
  disconnect: jest.fn(),
};

jest.mock('socket.io-client', () => ({
  io: jest.fn(() => mockFakeSocket),
}));

jest.mock('../config', () => ({
  config: { socketUrl: 'http://test.local' },
}));

import * as socketModuleNS from '../socket';

describe('socket module', () => {
  let mod: typeof socketModuleNS;
  let mockedIo: jest.Mock;

  beforeEach(() => {
    // CRITICAL: jest.resetModules() re-runs the jest.mock factory, which
    // creates a NEW `io` mock function each time. If we captured `io` at
    // the top of the file (the typical pattern), we'd be inspecting a
    // stale mock whose call history never grows — every test would see 0
    // calls. Solution: re-require socket.io-client AFTER resetModules to
    // get the fresh mock reference, then re-require the socket module.
    jest.resetModules();
    mockedIo = require('socket.io-client').io as jest.Mock;
    mod = require('../socket');

    mockFakeSocket.auth = undefined;
    mockFakeSocket.connected = false;
    mockFakeSocket.connect.mockClear();
    mockFakeSocket.disconnect.mockClear();
  });

  describe('getSocket', () => {
    it('creates a socket on first call with autoConnect=false and websocket transport', () => {
      const socket = mod.getSocket();

      expect(mockedIo).toHaveBeenCalledWith('http://test.local', {
        autoConnect: false,
        transports: ['websocket'],
      });
      expect(socket).toBe(mockFakeSocket);
    });

    it('returns the same socket instance on subsequent calls (singleton)', () => {
      const first = mod.getSocket();
      const second = mod.getSocket();

      expect(first).toBe(second);
      expect(mockedIo).toHaveBeenCalledTimes(1);
    });
  });

  describe('connectSocket', () => {
    it('sets the auth token and calls connect when the socket is not connected', () => {
      mod.connectSocket('jwt-token');

      expect(mockFakeSocket.auth).toEqual({ token: 'jwt-token' });
      expect(mockFakeSocket.connect).toHaveBeenCalledTimes(1);
    });

    it('does not call connect if the socket is already connected', () => {
      mockFakeSocket.connected = true;

      mod.connectSocket('jwt-token');

      expect(mockFakeSocket.auth).toEqual({ token: 'jwt-token' });
      expect(mockFakeSocket.connect).not.toHaveBeenCalled();
    });
  });

  describe('disconnectSocket', () => {
    it('disconnects the socket when it is connected', () => {
      mod.getSocket();
      mockFakeSocket.connected = true;

      mod.disconnectSocket();

      expect(mockFakeSocket.disconnect).toHaveBeenCalledTimes(1);
    });

    it('does nothing when the socket is not connected', () => {
      mod.getSocket();

      mod.disconnectSocket();

      expect(mockFakeSocket.disconnect).not.toHaveBeenCalled();
    });

    it('does nothing when no socket has been created yet', () => {
      mod.disconnectSocket();

      expect(mockFakeSocket.disconnect).not.toHaveBeenCalled();
    });
  });
});
