import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Server, Socket } from 'socket.io';
import { Repository } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { JwtPayload } from '../interfaces';

/**
 * Authenticates a websocket connection from `handshake.auth.token`, loading the
 * active user the same way `JwtStrategy.validate` does.
 */
@Injectable()
export class WsAuthService {
  private readonly logger = new Logger(WsAuthService.name);
  private readonly secret: string;
  private readonly attached = new WeakSet<Server>();

  constructor(
    private readonly jwtService: JwtService,
    configService: ConfigService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {
    this.secret = configService.getOrThrow<string>('JWT_SECRET');
  }

  /**
   * Registers the authentication middleware once per server instance, so
   * gateways sharing a server can all call it safely.
   */
  attach(server: Server): void {
    if (this.attached.has(server)) return;
    this.attached.add(server);
    server.use(async (socket, next) => {
      try {
        if (await this.authenticate(socket)) return next();
      } catch (error) {
        // Fail closed with a generic message, but keep the cause server-side so an
        // outage is not mistaken for a bad token.
        this.logger.warn(
          `Socket auth failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      next(new Error('Unauthorized'));
    });
  }

  /** Returns the user (also stored on `socket.data.user`) or null when rejected. */
  async authenticate(socket: Socket): Promise<User | null> {
    const token = socket.handshake?.auth?.token;
    if (typeof token !== 'string' || token.length === 0) return null;

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token, { secret: this.secret });
    } catch {
      return null;
    }
    if (!payload || typeof payload.id !== 'string') return null;

    const user = await this.userRepository.findOne({
      where: { id: payload.id, isActive: true },
      relations: ['roles', 'roles.permissions'],
    });
    if (!user) return null;

    socket.data.user = user;
    return user;
  }
}
