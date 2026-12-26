import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/infrastructure/prisma/prisma.service';
import { IssueInvoicePort } from '../../../application/ports/issue-invoice.port';
import { Invoice } from '../../../domain/entities/invoice.entity';
import {
  InvalidInvoiceTransitionError,
  InvoiceNotFoundError,
} from '../../../domain/errors/invoice.errors';
import { InvoiceNumber } from '../../../domain/value-objects/invoice-number.vo';
import { mapPrismaInvoiceToDomain } from './prisma-invoice.mapper';

interface SequenceRow {
  last_number: number;
}

@Injectable()
export class PrismaIssueInvoiceAdapter implements IssueInvoicePort {
  constructor(private readonly prisma: PrismaService) {}

  async issueDraftWithNextNumber(
    invoiceId: string,
    now: Date = new Date(),
  ): Promise<Invoice> {
    return this.prisma.$transaction(async (tx) => {
      // Bloqueo de fila para serializar intentos concurrentes sobre la misma factura
      // sin consumir un consecutivo si la segunda solicitud ya encuentra la factura emitida.
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM invoices WHERE id = ${invoiceId}::uuid FOR UPDATE
      `;
      if (locked.length === 0) {
        throw new InvoiceNotFoundError(invoiceId);
      }

      const record = await tx.invoice.findUnique({
        where: { id: invoiceId },
        include: { lines: { orderBy: { id: 'asc' } } },
      });
      if (!record) {
        throw new InvoiceNotFoundError(invoiceId);
      }

      const invoice = mapPrismaInvoiceToDomain(record);
      invoice.assertCanIssue(now);

      const issueYear = invoice.getIssueYear();

      // Upsert atómico por año: PostgreSQL serializa la actualización del consecutivo
      const sequenceRows = await tx.$queryRaw<SequenceRow[]>`
        INSERT INTO invoice_sequences (year, last_number)
        VALUES (${issueYear}, 1)
        ON CONFLICT (year)
        DO UPDATE SET last_number = invoice_sequences.last_number + 1
        RETURNING last_number
      `;

      const nextSequence = sequenceRows[0]?.last_number;
      if (!nextSequence) {
        throw new Error('No se pudo obtener el siguiente consecutivo de factura.');
      }

      const invoiceNumber = InvoiceNumber.fromParts(issueYear, nextSequence);
      invoice.issue(invoiceNumber, now);

      const updateResult = await tx.invoice.updateMany({
        where: {
          id: invoiceId,
          status: 'BORRADOR',
          number: null,
        },
        data: {
          status: 'EMITIDA',
          number: invoiceNumber.format(),
          issuedAt: now,
          updatedAt: now,
        },
      });

      if (updateResult.count !== 1) {
        throw new InvalidInvoiceTransitionError(
          'La factura ya no está en estado BORRADOR o fue emitida por otra solicitud.',
        );
      }

      return invoice;
    });
  }
}
