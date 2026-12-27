import { Controller, Get, Param, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  buildAssetLinks,
  isRoomCode,
  parseFingerprints,
  renderJoinPage,
} from './app-links';

/**
 * Public documents that make a room code shareable as an https link. They are
 * mounted outside the `api/v1` prefix (see SHARE_ROUTES_OUTSIDE_PREFIX) and
 * answer through `@Res()` so the API response envelope does not wrap them.
 */
@ApiExcludeController()
@Controller()
export class ShareController {
  constructor(private readonly config: ConfigService) {}

  @Get('.well-known/assetlinks.json')
  assetLinks(@Res() res: Response): void {
    const document = buildAssetLinks(
      parseFingerprints(
        this.config.get<string>('ANDROID_APP_SHA256_FINGERPRINTS'),
      ),
    );
    if (!document) {
      res.status(404).end();
      return;
    }
    res.type('application/json').send(document);
  }

  @Get('join/:roomCode')
  join(@Param('roomCode') roomCode: string, @Res() res: Response): void {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
      'Cache-Control': 'no-store',
    });
    if (!isRoomCode(roomCode)) {
      // Nothing from the request is echoed back.
      res.status(404).type('text/plain').send('Sala no encontrada');
      return;
    }
    res
      .type('text/html')
      .send(
        renderJoinPage(roomCode, this.config.get<string>('APP_LINK_BASE') ?? ''),
      );
  }
}
