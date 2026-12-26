import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { DomainExceptionFilter } from '../../src/shared/presentation/filters/domain-exception.filter';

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

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('verifica GET /api/health', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('up');
  });

  it('flujo completo: crear borrador -> emitir -> consultar -> rechazar edición', async () => {
    const suffix = Date.now().toString();
    const customerRes = await request(app.getHttpServer())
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

    const productRes = await request(app.getHttpServer())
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
    const draftRes = await request(app.getHttpServer())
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
    expect(draft.subtotal).toBe('212.50');
    expect(draft.taxTotal).toBe('14.88');
    expect(draft.total).toBe('227.38');

    // 2. Emitir
    const issuedRes = await request(app.getHttpServer())
      .post(`/api/invoices/${draft.id}/issue`)
      .expect(200);
    const issued = issuedRes.body as InvoiceBody;

    expect(issued.status).toBe('EMITIDA');
    expect(issued.number).toMatch(/^INV-2026-\d{6}$/);

    // 3. Consultar
    const getRes = await request(app.getHttpServer())
      .get(`/api/invoices/${draft.id}`)
      .expect(200);
    expect((getRes.body as InvoiceBody).number).toBe(issued.number);

    // 4. Intentar editar factura emitida -> 409 INVOICE_NOT_EDITABLE
    const editRes = await request(app.getHttpServer())
      .patch(`/api/invoices/${draft.id}`)
      .send({ dueDate: '2027-02-01' })
      .expect(409);
    expect(editRes.body.code).toBe('INVOICE_NOT_EDITABLE');

    // 5. Pagar y luego intentar anular -> 409 INVALID_INVOICE_TRANSITION
    const paidRes = await request(app.getHttpServer())
      .post(`/api/invoices/${draft.id}/pay`)
      .expect(200);
    expect((paidRes.body as InvoiceBody).status).toBe('PAGADA');

    const cancelRes = await request(app.getHttpServer())
      .post(`/api/invoices/${draft.id}/cancel`)
      .send({ reason: 'No debería permitirse' })
      .expect(409);
    expect(cancelRes.body.code).toBe('INVALID_INVOICE_TRANSITION');
  });
});
