import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/shared/presentation/filters/domain-exception.filter';
import type { NextFunction, Request, Response } from 'express';
import {
  configureE2eAuthEnvironment,
  createAuthenticatedTestClient,
} from './auth-test-client';

describe('Reports API (e2e)', () => {
  let app: INestApplication;
  let agent: ReturnType<typeof request.agent>;
  let cleanupTestUser: (() => Promise<void>) | undefined;

  beforeAll(async () => {
    configureE2eAuthEnvironment();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.use((_request: Request, response: Response, next: NextFunction) => {
      response.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      next();
    });
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();
    const authenticatedClient = await createAuthenticatedTestClient(
      app,
      app.get(PrismaService),
    );
    agent = authenticatedClient.agent;
    cleanupTestUser = authenticatedClient.cleanup;
  });

  afterAll(async () => {
    await cleanupTestUser?.();
    await app.close();
  });

  const get = (query: string) =>
    agent.get(`/api/reports/monthly${query}`);

  it('devuelve una lista para un período válido', async () => {
    const res = await get('?fromMonth=2026-01&toMonth=2026-12').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it.each([
    ['', 'Indica los meses del reporte con el formato AAAA-MM.'],
    ['?fromMonth=2026-13&toMonth=2026-12', 'Indica los meses del reporte con el formato AAAA-MM.'],
    ['?fromMonth=2026-12&toMonth=2026-01', 'El mes inicial no puede ser posterior al mes final.'],
    ['?fromMonth=2024-01&toMonth=2026-12', 'El período máximo del reporte es de 24 meses.'],
    [
      '?fromMonth=2026-01&toMonth=2026-12&customerId=abc',
      'Verifica la información ingresada e intenta nuevamente.',
    ],
  ])('rechaza "%s" con 400', async (query, message) => {
    const res = await get(query).expect(400);
    expect(res.body.message).toBe(message);
  });
});
