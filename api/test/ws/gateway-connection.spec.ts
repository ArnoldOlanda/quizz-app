import { RoomGateway } from 'src/room/room.gateway';
import { GameGateway } from 'src/game/game.gateway';

function makeSocket() {
  return { id: 's1', disconnect: jest.fn(), data: {} };
}

const gateways: [string, (auth: unknown) => { handleConnection: (s: never) => Promise<void> }][] = [
  ['RoomGateway', (auth) => new RoomGateway({} as never, {} as never, auth as never) as never],
  ['GameGateway', (auth) => new GameGateway({} as never, {} as never, auth as never) as never],
];

describe.each(gateways)('%s connection auth', (_name, build) => {
  it('disconnects the client when authentication fails', async () => {
    const auth = { authenticate: jest.fn().mockResolvedValue(null) };
    const socket = makeSocket();

    await build(auth).handleConnection(socket as never);

    expect(auth.authenticate).toHaveBeenCalledWith(socket);
    expect(socket.disconnect).toHaveBeenCalledWith(true);
  });

  it('disconnects the client when the verification throws', async () => {
    const auth = { authenticate: jest.fn().mockRejectedValue(new Error('db down')) };
    const socket = makeSocket();

    await build(auth).handleConnection(socket as never);

    expect(socket.disconnect).toHaveBeenCalledWith(true);
  });

  it('keeps the client connected when authentication succeeds', async () => {
    const auth = { authenticate: jest.fn().mockResolvedValue({ id: 'u1' }) };
    const socket = makeSocket();

    await build(auth).handleConnection(socket as never);

    expect(socket.disconnect).not.toHaveBeenCalled();
  });
});
