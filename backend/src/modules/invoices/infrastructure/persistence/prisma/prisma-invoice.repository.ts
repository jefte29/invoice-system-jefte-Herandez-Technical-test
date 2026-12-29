import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { dateOnlyToUtcDate } from '../../../../../shared/domain/date-only';
import { PrismaService } from '../../../../../shared/infrastructure/prisma/prisma.service';
import {
  InvoiceRepository,
  ListInvoicesFilter,
  PaginatedInvoices,
} from '../../../application/ports/invoice.repository';
import { Invoice } from '../../../domain/entities/invoice.entity';
import {
  InvalidInvoiceTransitionError,
  InvoiceNotEditableError,
  InvoiceNotFoundError,
} from '../../../domain/errors/invoice.errors';
import {
  mapDomainStatusToPrisma,
  mapPrismaInvoiceToDomain,
} from './prisma-invoice.mapper';
import { InvoiceEvent, InvoiceStatus } from '../../../domain/enums/invoice-status.enum';
import { InvoiceStateMachine } from '../../../domain/services/invoice-state-machine';

@Injectable()
export class PrismaInvoiceRepository implements InvoiceRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Invoice | null> {
    const record = await this.prisma.invoice.findUnique({
      where: { id },
      include: { lines: { orderBy: { position: 'asc' } } },
    });
    return record ? mapPrismaInvoiceToDomain(record) : null;
  }

  async findPaginated(filter: ListInvoicesFilter): Promise<PaginatedInvoices> {
    const where: Prisma.InvoiceWhereInput = {};
    if (filter.status) {
      where.status = mapDomainStatusToPrisma(filter.status);
    }
    if (filter.customerId) {
      where.customerId = filter.customerId;
    }

    const skip = (filter.page - 1) * filter.pageSize;

    const [totalItems, records] = await this.prisma.$transaction([
      this.prisma.invoice.count({ where }),
      this.prisma.invoice.findMany({
        where,
        include: { lines: { orderBy: { position: 'asc' } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip,
        take: filter.pageSize,
      }),
    ]);

    return {
      items: records.map(mapPrismaInvoiceToDomain),
      page: filter.page,
      pageSize: filter.pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / filter.pageSize),
    };
  }

  async save(invoice: Invoice): Promise<Invoice> {
    const data = invoice.toSnapshot();
    const created = await this.prisma.invoice.create({
      data: {
        id: data.id,
        customerId: data.customerId,
        number: data.number,
        status: mapDomainStatusToPrisma(data.status),
        issueDate: dateOnlyToUtcDate(data.issueDate),
        dueDate: dateOnlyToUtcDate(data.dueDate),
        customerNameSnapshot: data.customerNameSnapshot,
        customerTaxIdSnapshot: data.customerTaxIdSnapshot,
        customerAddressSnapshot: data.customerAddressSnapshot,
        subtotal: data.subtotal,
        taxTotal: data.taxTotal,
        total: data.total,
        issuedAt: data.issuedAt,
        paidAt: data.paidAt,
        cancelledAt: data.cancelledAt,
        cancellationReason: data.cancellationReason,
        lines: {
          create: data.lines.map((line, position) => ({
            position,
            productId: line.productId,
            productCodeSnapshot: line.productCodeSnapshot,
            productNameSnapshot: line.productNameSnapshot,
            descriptionSnapshot: line.descriptionSnapshot,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            taxRate: line.taxRate,
            lineSubtotal: line.lineSubtotal,
            lineTax: line.lineTax,
            lineTotal: line.lineTotal,
          })),
        },
      },
      include: { lines: { orderBy: { position: 'asc' } } },
    });

    return mapPrismaInvoiceToDomain(created);
  }

  async update(invoice: Invoice, expectedStatus: InvoiceStatus): Promise<Invoice> {
    const data = invoice.toSnapshot();

    const updated = await this.prisma.$transaction(async (tx) => {
      // Actualización condicionada: bloquea la fila y vuelve a evaluar el estado
      // cuando otra transacción sobre la misma factura ya terminó.
      const guard = await tx.invoice.updateMany({
        where: { id: data.id, status: mapDomainStatusToPrisma(expectedStatus) },
        data: { updatedAt: data.updatedAt },
      });
      if (guard.count !== 1) {
        const current = await tx.invoice.findUnique({
          where: { id: data.id },
          select: { status: true },
        });
        if (!current) {
          throw new InvoiceNotFoundError(data.id);
        }
        throwStateConflict(current.status as InvoiceStatus, data.status);
      }

      await tx.invoiceLine.deleteMany({
        where: { invoiceId: data.id },
      });

      return tx.invoice.update({
        where: { id: data.id },
        data: {
          customerId: data.customerId,
          number: data.number,
          status: mapDomainStatusToPrisma(data.status),
          issueDate: dateOnlyToUtcDate(data.issueDate),
          dueDate: dateOnlyToUtcDate(data.dueDate),
          customerNameSnapshot: data.customerNameSnapshot,
          customerTaxIdSnapshot: data.customerTaxIdSnapshot,
          customerAddressSnapshot: data.customerAddressSnapshot,
          subtotal: data.subtotal,
          taxTotal: data.taxTotal,
          total: data.total,
          issuedAt: data.issuedAt,
          paidAt: data.paidAt,
          cancelledAt: data.cancelledAt,
          cancellationReason: data.cancellationReason,
          lines: {
            create: data.lines.map((line, position) => ({
              position,
              productId: line.productId,
              productCodeSnapshot: line.productCodeSnapshot,
              productNameSnapshot: line.productNameSnapshot,
              descriptionSnapshot: line.descriptionSnapshot,
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              taxRate: line.taxRate,
              lineSubtotal: line.lineSubtotal,
              lineTax: line.lineTax,
              lineTotal: line.lineTotal,
            })),
          },
        },
        include: { lines: { orderBy: { position: 'asc' } } },
      });
    });

    return mapPrismaInvoiceToDomain(updated);
  }
}

/** Traduce un cambio de estado simultáneo al mismo error que tendría una solicitud posterior. */
function throwStateConflict(current: InvoiceStatus, target: InvoiceStatus): never {
  if (target === InvoiceStatus.BORRADOR) {
    throw new InvoiceNotEditableError(current);
  }
  const event = target === InvoiceStatus.PAGADA ? InvoiceEvent.PAGAR : InvoiceEvent.ANULAR;
  InvoiceStateMachine.transition(current, event);
  throw new InvalidInvoiceTransitionError('La factura cambió de estado. Vuelve a cargarla.');
}
