import { config } from './config';

/**
 * `https://<server>/join/<code>`: the API serves it, and Android opens the app
 * directly when the link is verified (see the intent filter in app.json).
 */
export function buildRoomJoinUrl(origin: string, roomCode: string): string {
  return `${origin.replace(/\/+$/, '')}/join/${roomCode}`;
}

/**
 * Text sent through the system share sheet (WhatsApp, Telegram, SMS, ...).
 * It carries the code and the https join link, which chat apps make tappable
 * (a custom-scheme link would not be).
 */
export function buildRoomShareMessage(
  roomCode: string,
  origin: string = config.socketUrl
): string {
  return `Únete a mi sala en Quiz App con el código ${roomCode}\n${buildRoomJoinUrl(origin, roomCode)}`;
}
