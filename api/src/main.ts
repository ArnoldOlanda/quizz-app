import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger, ValidationPipe } from '@nestjs/common';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { buildCors } from './config/cors';
import { FormatResponseInterceptor } from './interceptors/formatResponse.interceptor';
import { HttpExceptionFilter } from './exceptionFilters/httpException.filter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { SHARE_ROUTES_OUTSIDE_PREFIX } from './share/app-links';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Server, ServerOptions } from 'socket.io';

// Both gateways (@WebSocketGateway() with no port) share ONE socket.io server created
// by this adapter, so these options apply to room and game sockets alike. Detect a
// silent network loss in ~20 s instead of the ~45 s default (25 s + 20 s).
class HeartbeatIoAdapter extends IoAdapter {
  createIOServer(port: number, options?: ServerOptions): Server {
    return super.createIOServer(port, {
      ...options,
      pingInterval: 10000,
      pingTimeout: 10000,
    }) as Server;
  }
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // In production the API sits behind a reverse proxy: trust its first hop so
  // req.ip (and with it the rate limiting) is the client's address, not the proxy's.
  if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  app.useWebSocketAdapter(new HeartbeatIoAdapter(app));
  app.use(morgan('dev'));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  app.useGlobalInterceptors(new FormatResponseInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter())
  app.use(cookieParser());
  // Read through ConfigService so values that live only in the .env file count,
  // not just real environment variables.
  const configService = app.get(ConfigService);
  app.enableCors(
    buildCors({
      NODE_ENV: configService.get<string>('NODE_ENV'),
      CORS_ORIGINS: configService.get<string>('CORS_ORIGINS'),
    }),
  );
  app.setGlobalPrefix('api/v1', { exclude: SHARE_ROUTES_OUTSIDE_PREFIX });

  const config = new DocumentBuilder()
    .addBearerAuth()
    .setTitle('Auth API')
    .setDescription('The Auth API description')
    .setVersion('1.0')
    .addTag('auth')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/v1/docs', app, documentFactory,{
    jsonDocumentUrl: 'api/v1/docs-json',
  });

  await app.listen(process.env.PORT ?? 3000);
  Logger.log(
    `Application is running on: http://localhost:${process.env.PORT ?? 3000}`,
  );
}
bootstrap();
