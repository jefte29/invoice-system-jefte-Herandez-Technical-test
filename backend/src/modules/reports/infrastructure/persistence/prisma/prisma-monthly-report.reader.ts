import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../../shared/infrastructure/prisma/prisma.service';
import type {
  MonthlyReportFilter,
  MonthlyReportReader,
  MonthlyReportRow,
} from '../../../application/ports/monthly-report.reader';

@Injectable()
export class PrismaMonthlyReportReader implements MonthlyReportReader {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * La agregación se hace en PostgreSQL. `groupBy` de Prisma no agrupa por mes,
   * así que se usa SQL parametrizado; los importes salen como texto.
   */
  read(filter: MonthlyReportFilter): Promise<MonthlyReportRow[]> {
    const byCustomer = filter.customerId
      ? Prisma.sql`AND i.customer_id = ${filter.customerId}::uuid`
      : Prisma.empty;

    return this.prisma.$queryRaw<MonthlyReportRow[]>`
      SELECT
        to_char(i.issue_date, 'YYYY-MM') AS "month",
        c.id AS "customerId",
        c.name AS "customerName",
        COUNT(*)::int AS "invoiceCount",
        SUM(i.total)::numeric(20, 2)::text AS "invoicedTotal",
        COALESCE(SUM(i.total) FILTER (WHERE i.status = 'PAGADA'), 0)::numeric(20, 2)::text AS "collectedTotal",
        COALESCE(SUM(i.total) FILTER (WHERE i.status = 'EMITIDA'), 0)::numeric(20, 2)::text AS "pendingTotal"
      FROM invoices i
      JOIN customers c ON c.id = i.customer_id
      WHERE i.status IN ('EMITIDA', 'PAGADA')
        AND i.issue_date >= to_date(${filter.fromMonth}, 'YYYY-MM')
        AND i.issue_date < to_date(${filter.toMonth}, 'YYYY-MM') + interval '1 month'
        ${byCustomer}
      GROUP BY 1, c.id, c.name
      ORDER BY 1 DESC, c.name, c.id
    `;
  }
}
