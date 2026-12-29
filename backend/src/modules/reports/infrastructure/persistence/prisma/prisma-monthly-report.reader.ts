import { Injectable } from '@nestjs/common';
import { InvoiceStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../../shared/infrastructure/prisma/prisma.service';
import type {
  MonthlyReportFilter,
  MonthlyReportReader,
  MonthlyReportRow,
} from '../../../application/ports/monthly-report.reader';

// Consulta y agrupa los totales mensuales por cliente para el reporte de facturación
@Injectable()
export class PrismaMonthlyReportReader implements MonthlyReportReader {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Agrupa facturas por día, cliente y estado en PostgreSQL, y luego consolida
   * los días por mes usando Prisma.Decimal para conservar la precisión monetaria.
   */
  async read(filter: MonthlyReportFilter): Promise<MonthlyReportRow[]> {
    const groups = await this.prisma.invoice.groupBy({
      by: ['issueDate', 'customerId', 'status'],
      where: {
        status: { in: [InvoiceStatus.EMITIDA, InvoiceStatus.PAGADA] },
        issueDate: {
          gte: monthStart(filter.fromMonth),
          lt: nextMonthStart(filter.toMonth),
        },
        ...(filter.customerId ? { customerId: filter.customerId } : {}),
      },
      _count: { _all: true },
      _sum: { total: true },
    });

    if (groups.length === 0) {
      return [];
    }

    const customerIds = [...new Set(groups.map((group) => group.customerId))];
    const customers = await this.prisma.customer.findMany({
      where: { id: { in: customerIds } },
      select: { id: true, name: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    const customerNames = new Map(
      customers.map((customer) => [customer.id, customer.name]),
    );
    const customerOrder = new Map(
      customers.map((customer, index) => [customer.id, index]),
    );

    const totals = new Map<
      string,
      {
        month: string;
        customerId: string;
        customerName: string;
        invoiceCount: number;
        invoicedTotal: Prisma.Decimal;
        collectedTotal: Prisma.Decimal;
        pendingTotal: Prisma.Decimal;
      }
    >();

    for (const group of groups) {
      const month = group.issueDate.toISOString().slice(0, 7);
      const key = `${month}:${group.customerId}`;
      let total = totals.get(key);

      if (!total) {
        const customerName = customerNames.get(group.customerId);
        if (customerName === undefined) {
          throw new Error(
            `No se encontró el cliente ${group.customerId} al construir el reporte mensual.`,
          );
        }

        total = {
          month,
          customerId: group.customerId,
          customerName,
          invoiceCount: 0,
          invoicedTotal: new Prisma.Decimal(0),
          collectedTotal: new Prisma.Decimal(0),
          pendingTotal: new Prisma.Decimal(0),
        };
        totals.set(key, total);
      }

      const amount = group._sum.total ?? new Prisma.Decimal(0);
      total.invoiceCount += group._count._all;
      total.invoicedTotal = total.invoicedTotal.plus(amount);

      if (group.status === InvoiceStatus.PAGADA) {
        total.collectedTotal = total.collectedTotal.plus(amount);
      } else if (group.status === InvoiceStatus.EMITIDA) {
        total.pendingTotal = total.pendingTotal.plus(amount);
      }
    }

    return [...totals.values()]
      .sort((left, right) => {
        const monthOrder = right.month.localeCompare(left.month);
        if (monthOrder !== 0) {
          return monthOrder;
        }
        return (
          (customerOrder.get(left.customerId) ?? Number.MAX_SAFE_INTEGER) -
          (customerOrder.get(right.customerId) ?? Number.MAX_SAFE_INTEGER)
        );
      })
      .map((total) => ({
        month: total.month,
        customerId: total.customerId,
        customerName: total.customerName,
        invoiceCount: total.invoiceCount,
        invoicedTotal: total.invoicedTotal.toFixed(2),
        collectedTotal: total.collectedTotal.toFixed(2),
        pendingTotal: total.pendingTotal.toFixed(2),
      }));
  }
}

function monthStart(month: string): Date {
  const [year, value] = month.split('-').map(Number);
  return new Date(Date.UTC(year, value - 1, 1));
}

function nextMonthStart(month: string): Date {
  const [year, value] = month.split('-').map(Number);
  return new Date(Date.UTC(year, value, 1));
}
