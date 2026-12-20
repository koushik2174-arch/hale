import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { loadConfig } from './config/env';
import { configureApp, createHttpAdapter } from './configure-app';

async function bootstrap(): Promise<void> {
  const config = loadConfig(process.env);
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    createHttpAdapter(config),
    { bufferLogs: true },
  );
  app.useLogger(app.get(Logger));
  configureApp(app, config);
  await app.listen(config.PORT, '0.0.0.0');
}

void bootstrap();
