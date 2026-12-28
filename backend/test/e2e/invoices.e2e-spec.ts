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
    expect(draftRes.body.message).toBe(
      'La factura se ha guardado como borrador correctamente.',
    );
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
    expect(issuedRes.body.message).toBe('La factura se ha emitido correctamente.');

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
    expect(editRes.body.message).toBe(
      'Esta factura ya fue emitida y no permite modificaciones.',
    );

    // 5. Pagar y luego intentar anular -> 409 INVALID_INVOICE_TRANSITION
    const paidRes = await request(app.getHttpServer())
      .post(`/api/invoices/${draft.id}/pay`)
      .expect(200);
    expect((paidRes.body as InvoiceBody).status).toBe('PAGADA');
    expect(paidRes.body.message).toBe(
      'La factura se ha marcado como pagada correctamente.',
    );

    const cancelRes = await request(app.getHttpServer())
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
    const customerRes = await request(app.getHttpServer())
      .post('/api/customers')
      .send({
        name: `Cliente ${suffix}`,
        taxId: suffix,
        email: 'orden@example.com',
        address: 'Ciudad de Panamá',
        phone: '+507 300-9999',
      })
      .expect(201);
    const productRes = await request(app.getHttpServer())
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

    const created = await request(app.getHttpServer())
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

    const fetched = await request(app.getHttpServer()).get(url).expect(200);
    expect(quantitiesOf(fetched.body)).toEqual(quantities);

    const reversed = [...quantities].reverse();
    const updated = await request(app.getHttpServer())
      .patch(url)
      .send({ lines: toLines(reversed) })
      .expect(200);
    expect(quantitiesOf(updated.body)).toEqual(reversed);

    const issued = await request(app.getHttpServer()).post(`${url}/issue`).expect(200);
    expect(quantitiesOf(issued.body)).toEqual(reversed);
  });
});
