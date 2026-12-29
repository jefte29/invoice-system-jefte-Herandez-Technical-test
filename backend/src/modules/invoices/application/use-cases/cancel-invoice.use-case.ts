import { Inject, Injectable } from '@nestjs/common';
import { Invoice } from '../../domain/entities/invoice.entity';
import { InvoiceNotFoundError } from '../../domain/errors/invoice.errors';
import {
  INVOICE_REPOSITORY,
  type InvoiceRepository,
} from '../ports/invoice.repository';

@Injectable()
export class CancelInvoiceUseCase {
  constructor(
    @Inject(INVOICE_REPOSITORY)
    private readonly invoices: InvoiceRepository,
  ) {}

  async execute(id: string, reason: string, now: Date = new Date()): Promise<Invoice> {
    const invoice = await this.invoices.findById(id);
    if (!invoice) {
      throw new InvoiceNotFoundError(id);
    }
    const previousStatus = invoice.status;
    invoice.cancel(reason, now);
    return this.invoices.update(invoice, previousStatus);
  }
}
