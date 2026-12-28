import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';
import { PrismaMonthlyReportReader } from '../../src/modules/reports/infrastructure/persistence/prisma/prisma-monthly-report.reader';

type Status = 'BORRADOR' | 'EMITIDA' | 'PAGADA' | 'ANULADA';

/** Agregación del reporte contra PostgreSQL real. Borra sus propios datos al terminar. */
describe('Monthly report (PostgreSQL integration)', () => {
  const prisma = new PrismaService();
  const reader = new PrismaMonthlyReportReader(prisma);
  const suffix = Date.now().toString();
  const first = { id: randomUUID(), name: `A Reporte ${suffix}` };
  const second = { id: randomUUID(), name: `B Reporte ${suffix}` };

  async function addInvoice(
    customer: typeof first,
    issueDate: string,
    status: Status,
    total: string,
  ): Promise<void> {
    await prisma.invoice.create({
      data: {
        id: randomUUID(),
        customerId: customer.id,
        status,
        issueDate: new Date(`${issueDate}T00:00:00Z`),
        dueDate: new Date(`${issueDate}T00:00:00Z`),
        customerNameSnapshot: 'Nombre anterior',
        customerTaxIdSnapshot: 'RUC',
        customerAddressSnapshot: 'Panamá',
        subtotal: total,
        taxTotal: '0.00',
        total,
      },
    });
  }

  /** Solo las filas de los clientes de esta prueba: la base puede tener más datos. */
  async function read(fromMonth: string, toMonth: string) {
    const rows = await reader.read({ fromMonth, toMonth });
    return rows.filter((row) => row.customerId === first.id || row.customerId === second.id);
  }

  beforeAll(async () => {
    await prisma.$connect();
    for (const customer of [first, second]) {
      await prisma.customer.create({
        data: {
          ...customer,
          taxId: `REP-${customer.id}`,
          email: 'reporte@example.com',
          address: 'Panamá',
          phone: '+507 300-7777',
        },
      });
    }
    await addInvoice(first, '2024-11-30', 'EMITIDA', '999.00'); // fuera del período
    await addInvoice(first, '2024-12-01', 'EMITIDA', '0.10');
    await addInvoice(first, '2024-12-31', 'PAGADA', '0.20');
    await addInvoice(first, '2024-12-15', 'BORRADOR', '500.00');
    await addInvoice(first, '2024-12-15', 'ANULADA', '700.00');
    await addInvoice(first, '2025-01-31', 'PAGADA', '9999999999.99');
    await addInvoice(first, '2025-01-01', 'PAGADA', '9999999999.99');
    await addInvoice(second, '2025-01-10', 'EMITIDA', '50.00');
    await addInvoice(second, '2025-02-01', 'PAGADA', '999.00'); // fuera del período
  });

  afterAll(async () => {
    const ids = [first.id, second.id];
    await prisma.invoice.deleteMany({ where: { customerId: { in: ids } } });
    await prisma.customer.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  });

  it('agrupa por mes y cliente, con límites de mes y año y sin borradores ni anuladas', async () => {
    await expect(read('2024-12', '2025-01')).resolves.toEqual([
      {
        month: '2025-01',
        customerId: first.id,
        customerName: first.name,
        invoiceCount: 2,
        invoicedTotal: '19999999999.98',
        collectedTotal: '19999999999.98',
        pendingTotal: '0.00',
      },
      {
        month: '2025-01',
        customerId: second.id,
        customerName: second.name,
        invoiceCount: 1,
        invoicedTotal: '50.00',
        collectedTotal: '0.00',
        pendingTotal: '50.00',
      },
      {
        month: '2024-12',
        customerId: first.id,
        customerName: first.name,
        invoiceCount: 2,
        invoicedTotal: '0.30',
        collectedTotal: '0.20',
        pendingTotal: '0.10',
      },
    ]);
  });

  it('filtra por cliente', async () => {
    const rows = await reader.read({
      fromMonth: '2024-12',
      toMonth: '2025-01',
      customerId: second.id,
    });

    expect(rows.map((row) => [row.month, row.customerId])).toEqual([['2025-01', second.id]]);
  });

  it('devuelve una lista vacía en un período sin facturas', async () => {
    await expect(read('2023-01', '2023-12')).resolves.toEqual([]);
  });
});
