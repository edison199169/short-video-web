import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { json } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const origins = (process.env.WEB_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({
    origin(origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) {
      // Native mobile clients and same-origin health checks do not send an Origin header.
      if (!origin || origins.includes(origin)) callback(null, true);
      else callback(new Error('该来源不在 CORS 允许列表中'));
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    maxAge: 86_400,
  });
  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(json({ limit: '256kb' }));
  app.setGlobalPrefix('v1');
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
  }));
  app.enableShutdownHooks();
  const port = Number(process.env.API_PORT || 3000);
  await app.listen(port, '0.0.0.0');
  console.log(`流光 API running at http://localhost:${port}/v1`);
}

void bootstrap();
