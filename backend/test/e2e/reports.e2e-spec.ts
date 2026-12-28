import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { DomainExceptionFilter } from '../../src/shared/presentation/filters/domain-exception.filter';

describe('Reports API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (query: string) =>
    request(app.getHttpServer()).get(`/api/reports/monthly${query}`);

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
