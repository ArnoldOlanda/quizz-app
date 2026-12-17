import { Socket } from 'socket.io';
import { User } from 'src/users/entities/user.entity';

/** The user authenticated at connection time, or undefined if the socket is not authenticated. */
export function getSocketUser(socket: Socket): User | undefined {
  return socket.data?.user as User | undefined;
}
