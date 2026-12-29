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

interface CustomerBody {
  id: string;
}
interface ProductBody {
  id: string;
}
interface InvoiceBody {
  id: string;
  number: string | null;
  status: string;
  subtotal: string;
  taxTotal: string;
  total: string;
  cancellationReason: string | null;
}

describe('Invoices API (e2e)', () => {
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
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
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

  it('verifica GET /api/health', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('up');
  });

  it('rechaza acceso sin cookie y permite consultar la sesión autenticada', async () => {
    const unauthenticated = await request(app.getHttpServer())
      .get('/api/customers')
      .expect(401);
    expect(unauthenticated.headers['cache-control']).toContain('no-store');
    const session = await agent.get('/api/auth/me').expect(200);
    expect(session.body.email).toMatch(/^e2e-/);
  });

  it('rechaza mutaciones desde un origen no permitido', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('Origin', 'https://attacker.example')
      .send({ email: 'unknown@example.test', password: 'not-a-real-password' })
      .expect(403);
  });

  it('responde 400, no 500, cuando un importe no cabe en la base de datos', async () => {
    const suffix = `${Date.now()}-max`;
    const customer = (
      await agent
        .post('/api/customers')
        .send({
          name: 'Cliente límite',
          taxId: `E2E-${suffix}`,
          email: 'limite@example.com',
          address: 'Panamá',
          phone: '+507 300-0000',
        })
        .expect(201)
    ).body as CustomerBody;
    const product = (
      await agent
        .post('/api/products')
        .send({ code: `E2E-${suffix}`, name: 'Límite', unitPrice: '1.00', taxRate: '7.00' })
        .expect(201)
    ).body as ProductBody;
    const invoiceWith = (quantity: string, unitPrice: string) =>
      agent.post('/api/invoices').send({
        customerId: customer.id,
        issueDate: '2026-01-10',
        dueDate: '2026-02-10',
        lines: [{ productId: product.id, quantity, unitPrice }],
      });

    const amount = await invoiceWith('99999999', '99999999.00').expect(400);
    expect(amount.body.code).toBe('AMOUNT_OUT_OF_RANGE');
    const quantity = await invoiceWith('1000000000', '1.00').expect(400);
    expect(quantity.body.code).toBe('QUANTITY_OUT_OF_RANGE');
    await agent
      .post('/api/products')
      .send({ code: `E2E-${suffix}-2`, name: 'Límite', unitPrice: '10000000000.00', taxRate: '7.00' })
      .expect(400);
  });

  it('flujo completo: crear borrador -> emitir -> consultar -> rechazar edición', async () => {
    const suffix = Date.now().toString();
    const customerRes = await agent
      .post('/api/customers')
      .send({
        name: `Cliente E2E ${suffix}`,
        taxId: `E2E-TAX-${suffix}`,
        email: `e2e-${suffix}@example.com`,
        address: 'Ciudad de Panamá',
        phone: '+507 300-9999',
      })
      .expect(201);
    const customer = customerRes.body as CustomerBody;

    const productRes = await agent
      .post('/api/products')
      .send({
        code: `E2E-PRD-${suffix}`,
        name: 'Servicio E2E',
        description: 'Prueba e2e',
        unitPrice: '85.00',
        taxRate: '7.00',
      })
      .expect(201);
    const product = productRes.body as ProductBody;

    // 1. Crear borrador
    const draftRes = await agent
      .post('/api/invoices')
      .send({
        customerId: customer.id,
        issueDate: '2026-12-26',
        dueDate: '2027-01-25',
        lines: [{ productId: product.id, quantity: '2.500' }],
      })
      .expect(201);
    const draft = draftRes.body as InvoiceBody;

    expect(draft.status).toBe('BORRADOR');
    expect(draft.number).toBeNull();
    expect(draftRes.body.message).toBe(
      'La factura se ha guardado como borrador correctamente.',
    );
    expect(draft.subtotal).toBe('212.50');
    expect(draft.taxTotal).toBe('14.88');
    expect(draft.total).toBe('227.38');

    // 2. Emitir
    const issuedRes = await agent
      .post(`/api/invoices/${draft.id}/issue`)
      .expect(200);
    const issued = issuedRes.body as InvoiceBody;

    expect(issued.status).toBe('EMITIDA');
    expect(issued.number).toMatch(/^INV-2026-\d{6}$/);
    expect(issuedRes.body.message).toBe('La factura se ha emitido correctamente.');

    // 3. Consultar
    const getRes = await agent
      .get(`/api/invoices/${draft.id}`)
      .expect(200);
    expect((getRes.body as InvoiceBody).number).toBe(issued.number);

    // 4. Intentar editar factura emitida -> 409 INVOICE_NOT_EDITABLE
    const editRes = await agent
      .patch(`/api/invoices/${draft.id}`)
      .send({ dueDate: '2027-02-01' })
      .expect(409);
    expect(editRes.body.code).toBe('INVOICE_NOT_EDITABLE');
    expect(editRes.body.message).toBe(
      'Esta factura ya fue emitida y no permite modificaciones.',
    );

    // 5. Pagar y luego intentar anular -> 409 INVALID_INVOICE_TRANSITION
    const paidRes = await agent
      .post(`/api/invoices/${draft.id}/pay`)
      .expect(200);
    expect((paidRes.body as InvoiceBody).status).toBe('PAGADA');
    expect(paidRes.body.message).toBe(
      'La factura se ha marcado como pagada correctamente.',
    );

    const cancelRes = await agent
      .post(`/api/invoices/${draft.id}/cancel`)
      .send({ reason: 'No debería permitirse' })
      .expect(409);
    expect(cancelRes.body.code).toBe('INVALID_INVOICE_TRANSITION');
    expect(cancelRes.body.message).toBe(
      'No es posible anular una factura que ya ha sido pagada.',
    );
  });

  it('conserva el orden de las líneas al crear, consultar, editar y emitir', async () => {
    const suffix = `ORD-${Date.now()}`;
    const customerRes = await agent
      .post('/api/customers')
      .send({
        name: `Cliente ${suffix}`,
        taxId: suffix,
        email: 'orden@example.com',
        address: 'Ciudad de Panamá',
        phone: '+507 300-9999',
      })
      .expect(201);
    const productRes = await agent
      .post('/api/products')
      .send({ code: suffix, name: 'Servicio', unitPrice: '10.00', taxRate: '7.00' })
      .expect(201);

    const quantities = ['1.000', '2.000', '3.000', '4.000', '5.000', '6.000'];
    const toLines = (values: string[]) =>
      values.map((quantity) => ({
        productId: (productRes.body as ProductBody).id,
        quantity,
      }));
    const quantitiesOf = (body: unknown) =>
      (body as { lines: { quantity: string }[] }).lines.map((line) => line.quantity);

    const created = await agent
      .post('/api/invoices')
      .send({
        customerId: (customerRes.body as CustomerBody).id,
        issueDate: '2026-12-26',
        dueDate: '2027-01-25',
        lines: toLines(quantities),
      })
      .expect(201);
    const url = `/api/invoices/${(created.body as InvoiceBody).id}`;
    expect(quantitiesOf(created.body)).toEqual(quantities);

    const fetched = await agent.get(url).expect(200);
    expect(quantitiesOf(fetched.body)).toEqual(quantities);

    const reversed = [...quantities].reverse();
    const updated = await agent
      .patch(url)
      .send({ lines: toLines(reversed) })
      .expect(200);
    expect(quantitiesOf(updated.body)).toEqual(reversed);

    const issued = await agent.post(`${url}/issue`).expect(200);
    expect(quantitiesOf(issued.body)).toEqual(reversed);
  });

  it('cierra sesión borrando la cookie y bloquea solicitudes posteriores', async () => {
    const logout = await agent.post('/api/auth/logout').expect(200);
    expect(logout.body.message).toBe('La sesión se ha cerrado correctamente.');
    await agent.get('/api/customers').expect(401);
  });
});
