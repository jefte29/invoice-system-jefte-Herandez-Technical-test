import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepository,
} from '../../../customers/application/customer.repository';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../../../products/application/product.repository';
import { Invoice } from '../../domain/entities/invoice.entity';
import { InvoiceCustomerNotFoundError } from '../../domain/errors/invoice.errors';
import {
  INVOICE_REPOSITORY,
  type InvoiceRepository,
} from '../ports/invoice.repository';
import { buildInvoiceLines, type DraftLineRequest } from './build-invoice-lines';

export interface CreateDraftInvoiceInput {
  customerId: string;
  issueDate: string;
  dueDate: string;
  lines: DraftLineRequest[];
}

@Injectable()
export class CreateDraftInvoiceUseCase {
  constructor(
    @Inject(INVOICE_REPOSITORY)
    private readonly invoices: InvoiceRepository,
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customers: CustomerRepository,
    @Inject(PRODUCT_REPOSITORY)
    private readonly products: ProductRepository,
  ) {}

  async execute(input: CreateDraftInvoiceInput): Promise<Invoice> {
    const customer = await this.customers.findById(input.customerId);
    if (!customer) {
      throw new InvoiceCustomerNotFoundError(input.customerId);
    }

    const catalogProducts = await this.products.findByIds(
      input.lines.map((line) => line.productId),
    );
    const lines = buildInvoiceLines(input.lines, catalogProducts);

    const invoice = Invoice.createDraft({
      id: randomUUID(),
      customer: {
        customerId: customer.id,
        customerNameSnapshot: customer.name,
        customerTaxIdSnapshot: customer.taxId,
        customerAddressSnapshot: customer.address,
      },
      issueDate: input.issueDate,
      dueDate: input.dueDate,
      lines,
    });

    return this.invoices.save(invoice);
  }
}
