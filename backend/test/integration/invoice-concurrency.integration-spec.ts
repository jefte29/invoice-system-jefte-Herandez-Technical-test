import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';
import { PrismaIssueInvoiceAdapter } from '../../src/modules/invoices/infrastructure/persistence/prisma/prisma-issue-invoice.adapter';
import { PrismaInvoiceRepository } from '../../src/modules/invoices/infrastructure/persistence/prisma/prisma-invoice.repository';
import { InvoiceStatus } from '../../src/modules/invoices/domain/enums/invoice-status.enum';
import { Invoice } from '../../src/modules/invoices/domain/entities/invoice.entity';
import { InvoiceLine } from '../../src/modules/invoices/domain/value-objects/invoice-line.vo';
import {
  InvalidInvoiceTransitionError,
  InvoiceNotEditableError,
} from '../../src/modules/invoices/domain/errors/invoice.errors';

/**
 * Prueba de integración contra PostgreSQL real para validar numeración concurrente.
 * Ejecutar con la BD arriba:
 *   npm run test:integration
 */
describe('Invoice concurrent numbering (PostgreSQL integration)', () => {
  const prisma = new PrismaService();
  const invoiceRepo = new PrismaInvoiceRepository(prisma);
  const issueAdapter = new PrismaIssueInvoiceAdapter(prisma);

  let customerId: string;
  let productId: string;

  beforeAll(async () => {
    await prisma.$connect();
    const suffix = Date.now().toString();
    const customer = await prisma.customer.create({
      data: {
        id: randomUUID(),
        name: `Concurrencia ${suffix}`,
        taxId: `CONC-${suffix}`,
        email: `conc-${suffix}@example.com`,
        address: 'Panamá',
        phone: '+507 300-8888',
      },
    });
    const product = await prisma.product.create({
      data: {
        id: randomUUID(),
        code: `CONC-P-${suffix}`,
        name: 'Servicio Concurrencia',
        unitPrice: '50.00',
        taxRate: '7.00',
      },
    });
    customerId = customer.id;
    productId = product.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function createDraft(issueDate = '2026-12-26'): Promise<Invoice> {
    const invoice = Invoice.createDraft({
      id: randomUUID(),
      customer: {
        customerId,
        customerNameSnapshot: 'Cliente Concurrencia',
        customerTaxIdSnapshot: 'CONC-TAX',
        customerAddressSnapshot: 'Panamá',
      },
      issueDate,
      dueDate: '2027-01-25',
      lines: [
        InvoiceLine.create({
          productId,
          productCodeSnapshot: 'CONC-P',
          productNameSnapshot: 'Servicio Concurrencia',
          descriptionSnapshot: null,
          quantity: '1.000',
          unitPrice: '50.00',
          taxRate: '7.00',
        }),
      ],
    });
    return invoiceRepo.save(invoice);
  }

  it('asigna números únicos y consecutivos al emitir 8 facturas distintas en paralelo', async () => {
    const drafts = await Promise.all(Array.from({ length: 8 }, () => createDraft('2026-12-26')));
    const now = new Date('2026-12-26T18:00:00.000Z');

    const issued = await Promise.all(
      drafts.map((draft) => issueAdapter.issueDraftWithNextNumber(draft.id, now)),
    );

    const numbers = issued.map((inv) => inv.number!.format());
    const uniqueNumbers = new Set(numbers);
    expect(uniqueNumbers.size).toBe(8);

    const sequences = issued
      .map((inv) => inv.number!.sequence)
      .sort((a, b) => a - b);

    for (let i = 1; i < sequences.length; i += 1) {
      expect(sequences[i]).toBe(sequences[i - 1] + 1);
    }
  });

  it('permite una sola emisión cuando 2 solicitudes compiten por la misma factura', async () => {
    const draft = await createDraft('2026-12-26');
    const now = new Date('2026-12-26T18:00:00.000Z');

    const results = await Promise.allSettled([
      issueAdapter.issueDraftWithNextNumber(draft.id, now),
      issueAdapter.issueDraftWithNextNumber(draft.id, now),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
      InvalidInvoiceTransitionError,
    );
  });

  const now = new Date('2026-12-26T18:00:00.000Z');

  it('no deja que una edición leída antes de emitir revierta la factura', async () => {
    const draft = await createDraft();
    const stale = (await invoiceRepo.findById(draft.id))!;
    const issued = await issueAdapter.issueDraftWithNextNumber(draft.id, now);

    await expect(invoiceRepo.update(stale, InvoiceStatus.BORRADOR)).rejects.toBeInstanceOf(
      InvoiceNotEditableError,
    );

    const stored = (await invoiceRepo.findById(draft.id))!;
    expect(stored.status).toBe(InvoiceStatus.EMITIDA);
    expect(stored.number?.format()).toBe(issued.number?.format());
  });

  it('conserva la emisión cuando editar y emitir llegan a la vez', async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const draft = await createDraft();
      const edit = (await invoiceRepo.findById(draft.id))!;
      const [issue] = await Promise.allSettled([
        issueAdapter.issueDraftWithNextNumber(draft.id, now),
        invoiceRepo.update(edit, InvoiceStatus.BORRADOR),
      ]);

      expect(issue.status).toBe('fulfilled');
      const stored = (await invoiceRepo.findById(draft.id))!;
      expect(stored.status).toBe(InvoiceStatus.EMITIDA);
      expect(stored.number).not.toBeNull();
    }
  });

  it('acepta solo una de dos solicitudes simultáneas de pagar y anular', async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const draft = await createDraft();
      await issueAdapter.issueDraftWithNextNumber(draft.id, now);
      const toPay = (await invoiceRepo.findById(draft.id))!;
      const toCancel = (await invoiceRepo.findById(draft.id))!;
      toPay.markAsPaid(now);
      toCancel.cancel('Carrera', now);

      const results = await Promise.allSettled([
        invoiceRepo.update(toPay, InvoiceStatus.EMITIDA),
        invoiceRepo.update(toCancel, InvoiceStatus.EMITIDA),
      ]);

      const rejected = results.filter((r) => r.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(InvalidInvoiceTransitionError);
      const winner = results[0].status === 'fulfilled' ? InvoiceStatus.PAGADA : InvoiceStatus.ANULADA;
      expect((await invoiceRepo.findById(draft.id))!.status).toBe(winner);
    }
  });
});
