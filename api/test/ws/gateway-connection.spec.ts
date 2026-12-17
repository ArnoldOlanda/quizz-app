import { RoomGateway } from 'src/room/room.gateway';
import { GameGateway } from 'src/game/game.gateway';

type Built = { afterInit: (s: unknown) => void; handleConnection?: unknown };

const gateways: [string, (auth: unknown) => Built][] = [
  ['RoomGateway', (auth) => new RoomGateway({} as never, {} as never, auth as never) as never],
  ['GameGateway', (auth) => new GameGateway({} as never, {} as never, auth as never) as never],
];

describe.each(gateways)('%s connection auth', (_name, build) => {
  it('registers the auth middleware on the server in afterInit', () => {
    const auth = { attach: jest.fn() };
    const server = { use: jest.fn() };

    build(auth).afterInit(server);

    expect(auth.attach).toHaveBeenCalledWith(server);
  });

  it('no longer authenticates per connection in handleConnection', () => {
    const auth = { attach: jest.fn(), authenticate: jest.fn() };
    const gateway = build(auth);

    expect(gateway.handleConnection).toBeUndefined();
    expect(auth.authenticate).not.toHaveBeenCalled();
  });
});
