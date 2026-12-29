import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { DomainExceptionFilter } from './shared/presentation/filters/domain-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.use(
    (_request: Request, response: Response, next: NextFunction): void => {
      response.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, private',
      );
      response.setHeader('Pragma', 'no-cache');
      response.setHeader('Expires', '0');
      next();
    },
  );

  const webOrigins = (process.env.WEB_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => new URL(origin.trim()).origin);
  app.enableCors({
    origin: webOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new DomainExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Invoicer API')
    .setDescription(
      'API REST de facturación (clientes, productos/servicios y facturas) con USD, ITBMS y numeración consecutiva concurrente.',
    )
    .setVersion('1.0')
    .addCookieAuth(
      process.env.AUTH_COOKIE_NAME ?? 'invoicer_session',
      { type: 'apiKey', in: 'cookie' },
      'cookieAuth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.API_PORT ?? process.env.PORT ?? 3001);
  await app.listen(port);

  logger.log(`Invoicer API escuchando en http://localhost:${port}/api`);
  logger.log(`Swagger disponible en http://localhost:${port}/api/docs`);
}

void bootstrap();
