import { Inject, Injectable } from '@nestjs/common';
import { Invoice } from '../../domain/entities/invoice.entity';
import { InvoiceNotFoundError } from '../../domain/errors/invoice.errors';
import {
  INVOICE_REPOSITORY,
  type InvoiceRepository,
  type ListInvoicesFilter,
  type PaginatedInvoices,
} from '../ports/invoice.repository';

@Injectable()
export class GetInvoiceByIdUseCase {
  constructor(
    @Inject(INVOICE_REPOSITORY)
    private readonly invoices: InvoiceRepository,
  ) {}

  async execute(id: string): Promise<Invoice> {
    const invoice = await this.invoices.findById(id);
    if (!invoice) {
      throw new InvoiceNotFoundError(id);
    }
    return invoice;
  }
}

@Injectable()
export class ListInvoicesUseCase {
  constructor(
    @Inject(INVOICE_REPOSITORY)
    private readonly invoices: InvoiceRepository,
  ) {}

  async execute(filter: ListInvoicesFilter): Promise<PaginatedInvoices> {
    return this.invoices.findPaginated(filter);
  }
}
