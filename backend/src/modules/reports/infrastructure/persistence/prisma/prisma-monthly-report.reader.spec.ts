import { InvoiceStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../../shared/infrastructure/prisma/prisma.service';
import { PrismaMonthlyReportReader } from './prisma-monthly-report.reader';

describe('PrismaMonthlyReportReader', () => {
  it('consolida los grupos diarios por mes, cliente y estado conservando el orden', async () => {
    const groups = [
      {
        issueDate: new Date('2026-01-03T00:00:00.000Z'),
        customerId: 'customer-z',
        status: InvoiceStatus.PAGADA,
        _count: { _all: 1 },
        _sum: { total: new Prisma.Decimal('10.10') },
      },
      {
        issueDate: new Date('2026-01-04T00:00:00.000Z'),
        customerId: 'customer-z',
        status: InvoiceStatus.EMITIDA,
        _count: { _all: 1 },
        _sum: { total: new Prisma.Decimal('2.01') },
      },
      {
        issueDate: new Date('2026-01-05T00:00:00.000Z'),
        customerId: 'customer-a',
        status: InvoiceStatus.EMITIDA,
        _count: { _all: 1 },
        _sum: { total: new Prisma.Decimal('30.00') },
      },
      {
        issueDate: new Date('2026-02-01T00:00:00.000Z'),
        customerId: 'customer-z',
        status: InvoiceStatus.PAGADA,
        _count: { _all: 1 },
        _sum: { total: new Prisma.Decimal('4.00') },
      },
    ];
    const groupBy = jest.fn().mockResolvedValue(groups);
    const findMany = jest.fn().mockResolvedValue([
      { id: 'customer-a', name: 'Acme' },
      { id: 'customer-z', name: 'Zulu' },
    ]);
    const prisma = {
      invoice: { groupBy },
      customer: { findMany },
    } as unknown as PrismaService;
    const reader = new PrismaMonthlyReportReader(prisma);

    await expect(
      reader.read({ fromMonth: '2026-01', toMonth: '2026-02' }),
    ).resolves.toEqual([
      {
        month: '2026-02',
        customerId: 'customer-z',
        customerName: 'Zulu',
        invoiceCount: 1,
        invoicedTotal: '4.00',
        collectedTotal: '4.00',
        pendingTotal: '0.00',
      },
      {
        month: '2026-01',
        customerId: 'customer-a',
        customerName: 'Acme',
        invoiceCount: 1,
        invoicedTotal: '30.00',
        collectedTotal: '0.00',
        pendingTotal: '30.00',
      },
      {
        month: '2026-01',
        customerId: 'customer-z',
        customerName: 'Zulu',
        invoiceCount: 2,
        invoicedTotal: '12.11',
        collectedTotal: '10.10',
        pendingTotal: '2.01',
      },
    ]);

    expect(groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        by: ['issueDate', 'customerId', 'status'],
        where: expect.objectContaining({
          issueDate: {
            gte: new Date('2026-01-01T00:00:00.000Z'),
            lt: new Date('2026-03-01T00:00:00.000Z'),
          },
          status: { in: [InvoiceStatus.EMITIDA, InvoiceStatus.PAGADA] },
        }),
      }),
    );
  });

  it('aplica el filtro por cliente y evita consultar clientes si no hay facturas', async () => {
    const groupBy = jest.fn().mockResolvedValue([]);
    const findMany = jest.fn();
    const prisma = {
      invoice: { groupBy },
      customer: { findMany },
    } as unknown as PrismaService;
    const reader = new PrismaMonthlyReportReader(prisma);

    await expect(
      reader.read({
        fromMonth: '2026-01',
        toMonth: '2026-01',
        customerId: 'customer-a',
      }),
    ).resolves.toEqual([]);

    expect(groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ customerId: 'customer-a' }),
      }),
    );
    expect(findMany).not.toHaveBeenCalled();
  });
});
