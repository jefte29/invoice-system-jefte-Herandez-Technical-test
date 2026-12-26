import {
  Invoice as PrismaInvoice,
  InvoiceLine as PrismaInvoiceLine,
  InvoiceStatus as PrismaInvoiceStatus,
} from '@prisma/client';
import { utcDateToDateOnly } from '../../../../../shared/domain/date-only';
import { Money } from '../../../../../shared/domain/value-objects/money.vo';
import { Invoice } from '../../../domain/entities/invoice.entity';
import { InvoiceStatus } from '../../../domain/enums/invoice-status.enum';
import { InvoiceLine } from '../../../domain/value-objects/invoice-line.vo';
import { InvoiceNumber } from '../../../domain/value-objects/invoice-number.vo';

export type PrismaInvoiceWithLines = PrismaInvoice & {
  lines: PrismaInvoiceLine[];
};

export function mapPrismaStatusToDomain(status: PrismaInvoiceStatus): InvoiceStatus {
  return status as unknown as InvoiceStatus;
}

export function mapDomainStatusToPrisma(status: InvoiceStatus): PrismaInvoiceStatus {
  return status as unknown as PrismaInvoiceStatus;
}

export function mapPrismaInvoiceToDomain(record: PrismaInvoiceWithLines): Invoice {
  const lines = record.lines.map((line) =>
    InvoiceLine.create({
      id: line.id,
      productId: line.productId,
      productCodeSnapshot: line.productCodeSnapshot,
      productNameSnapshot: line.productNameSnapshot,
      descriptionSnapshot: line.descriptionSnapshot,
      quantity: line.quantity.toString(),
      unitPrice: line.unitPrice.toString(),
      taxRate: line.taxRate.toString(),
    }),
  );

  return Invoice.reconstitute({
    id: record.id,
    customerId: record.customerId,
    number: record.number ? InvoiceNumber.parse(record.number) : null,
    status: mapPrismaStatusToDomain(record.status),
    issueDate: utcDateToDateOnly(record.issueDate),
    dueDate: utcDateToDateOnly(record.dueDate),
    customerNameSnapshot: record.customerNameSnapshot,
    customerTaxIdSnapshot: record.customerTaxIdSnapshot,
    customerAddressSnapshot: record.customerAddressSnapshot,
    lines,
    subtotal: Money.from(record.subtotal.toString(), 'subtotal'),
    taxTotal: Money.from(record.taxTotal.toString(), 'taxTotal'),
    total: Money.from(record.total.toString(), 'total'),
    issuedAt: record.issuedAt,
    paidAt: record.paidAt,
    cancelledAt: record.cancelledAt,
    cancellationReason: record.cancellationReason,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });
}
