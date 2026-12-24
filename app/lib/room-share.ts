/**
 * Text sent through the system share sheet (WhatsApp, Telegram, SMS, ...).
 * Only the room code travels for now: custom-scheme links are not tappable in
 * most messaging apps, so a join link waits for a public https domain.
 */
export function buildRoomShareMessage(roomCode: string): string {
  return `Únete a mi sala en Quiz App con el código ${roomCode}`;
}
