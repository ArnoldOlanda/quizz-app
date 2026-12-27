import { buildRoomJoinUrl, buildRoomShareMessage } from '../room-share';

describe('room-share', () => {
  it('builds the https join link from the server origin', () => {
    expect(buildRoomJoinUrl('https://api.example.com', 'ABCD1234')).toBe(
      'https://api.example.com/join/ABCD1234'
    );
  });

  it('drops a trailing slash of the origin', () => {
    expect(buildRoomJoinUrl('https://api.example.com/', 'ABCD1234')).toBe(
      'https://api.example.com/join/ABCD1234'
    );
  });

  it('shares the code and the tappable link', () => {
    const message = buildRoomShareMessage('ABCD1234', 'https://api.example.com');

    expect(message).toContain('Únete a mi sala en Quiz App con el código ABCD1234');
    expect(message).toContain('https://api.example.com/join/ABCD1234');
  });
});
