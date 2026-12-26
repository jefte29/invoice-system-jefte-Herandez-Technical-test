import { Inject, Injectable } from '@nestjs/common';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepository,
} from '../../../customers/application/customer.repository';
import { CustomerNotFoundError } from '../../../customers/domain/customer.errors';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../../../products/application/product.repository';
import { CustomerSnapshot, Invoice } from '../../domain/entities/invoice.entity';
import { InvoiceStatus } from '../../domain/enums/invoice-status.enum';
import {
  InvoiceNotEditableError,
  InvoiceNotFoundError,
} from '../../domain/errors/invoice.errors';
import { InvoiceLine } from '../../domain/value-objects/invoice-line.vo';
import {
  INVOICE_REPOSITORY,
  type InvoiceRepository,
} from '../ports/invoice.repository';
import { buildInvoiceLines, type DraftLineRequest } from './build-invoice-lines';

export interface UpdateDraftInvoiceInput {
  id: string;
  customerId?: string;
  issueDate?: string;
  dueDate?: string;
  lines?: DraftLineRequest[];
}

@Injectable()
export class UpdateDraftInvoiceUseCase {
  constructor(
    @Inject(INVOICE_REPOSITORY)
    private readonly invoices: InvoiceRepository,
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customers: CustomerRepository,
    @Inject(PRODUCT_REPOSITORY)
    private readonly products: ProductRepository,
  ) {}

  async execute(input: UpdateDraftInvoiceInput): Promise<Invoice> {
    const invoice = await this.invoices.findById(input.id);
    if (!invoice) {
      throw new InvoiceNotFoundError(input.id);
    }
    if (invoice.status !== InvoiceStatus.BORRADOR) {
      throw new InvoiceNotEditableError(invoice.status);
    }

    let customerSnapshot: CustomerSnapshot | undefined;
    if (input.customerId !== undefined) {
      const customer = await this.customers.findById(input.customerId);
      if (!customer) {
        throw new CustomerNotFoundError(input.customerId);
      }
      customerSnapshot = {
        customerId: customer.id,
        customerNameSnapshot: customer.name,
        customerTaxIdSnapshot: customer.taxId,
        customerAddressSnapshot: customer.address,
      };
    }

    let builtLines: InvoiceLine[] | undefined;
    if (input.lines !== undefined) {
      const catalogProducts = await this.products.findByIds(
        input.lines.map((line) => line.productId),
      );
      builtLines = buildInvoiceLines(input.lines, catalogProducts);
    }

    invoice.updateDraft({
      customer: customerSnapshot,
      issueDate: input.issueDate,
      dueDate: input.dueDate,
      lines: builtLines,
    });

    return this.invoices.update(invoice);
  }
}
