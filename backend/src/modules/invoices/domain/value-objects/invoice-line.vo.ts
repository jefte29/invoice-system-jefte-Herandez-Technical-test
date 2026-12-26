import { Money } from '../../../../shared/domain/value-objects/money.vo';
import { TaxRate } from '../../../../shared/domain/value-objects/tax-rate.vo';
import { InvalidInvoiceDataError } from '../errors/invoice.errors';
import { Quantity } from './quantity.vo';

export interface InvoiceLineInput {
  id?: string;
  productId: string;
  productCodeSnapshot: string;
  productNameSnapshot: string;
  descriptionSnapshot: string | null;
  quantity: string;
  unitPrice: string;
  taxRate: string;
}

export interface InvoiceLineSnapshot {
  id?: string;
  productId: string;
  productCodeSnapshot: string;
  productNameSnapshot: string;
  descriptionSnapshot: string | null;
  quantity: string;
  unitPrice: string;
  taxRate: string;
  lineSubtotal: string;
  lineTax: string;
  lineTotal: string;
}

export class InvoiceLine {
  readonly id?: string;
  readonly productId: string;
  readonly productCodeSnapshot: string;
  readonly productNameSnapshot: string;
  readonly descriptionSnapshot: string | null;
  readonly quantity: Quantity;
  readonly unitPrice: Money;
  readonly taxRate: TaxRate;
  readonly lineSubtotal: Money;
  readonly lineTax: Money;
  readonly lineTotal: Money;

  private constructor(params: {
    id?: string;
    productId: string;
    productCodeSnapshot: string;
    productNameSnapshot: string;
    descriptionSnapshot: string | null;
    quantity: Quantity;
    unitPrice: Money;
    taxRate: TaxRate;
    lineSubtotal: Money;
    lineTax: Money;
    lineTotal: Money;
  }) {
    this.id = params.id;
    this.productId = params.productId;
    this.productCodeSnapshot = params.productCodeSnapshot;
    this.productNameSnapshot = params.productNameSnapshot;
    this.descriptionSnapshot = params.descriptionSnapshot;
    this.quantity = params.quantity;
    this.unitPrice = params.unitPrice;
    this.taxRate = params.taxRate;
    this.lineSubtotal = params.lineSubtotal;
    this.lineTax = params.lineTax;
    this.lineTotal = params.lineTotal;
  }

  static create(input: InvoiceLineInput): InvoiceLine {
    if (!input.productId.trim()) {
      throw new InvalidInvoiceDataError('Cada línea debe referenciar un producto válido.');
    }

    const quantity = Quantity.from(input.quantity);
    const unitPrice = Money.from(input.unitPrice, 'unitPrice');
    const taxRate = TaxRate.from(input.taxRate);

    // Política de redondeo por línea con ROUND_HALF_UP
    const lineSubtotal = unitPrice.multiplyByDecimal(quantity.toDecimal());
    const lineTax = lineSubtotal.multiplyByDecimal(taxRate.toFactor());
    const lineTotal = lineSubtotal.add(lineTax);

    return new InvoiceLine({
      id: input.id,
      productId: input.productId,
      productCodeSnapshot: input.productCodeSnapshot,
      productNameSnapshot: input.productNameSnapshot,
      descriptionSnapshot: input.descriptionSnapshot,
      quantity,
      unitPrice,
      taxRate,
      lineSubtotal,
      lineTax,
      lineTotal,
    });
  }

  toSnapshot(): InvoiceLineSnapshot {
    return {
      id: this.id,
      productId: this.productId,
      productCodeSnapshot: this.productCodeSnapshot,
      productNameSnapshot: this.productNameSnapshot,
      descriptionSnapshot: this.descriptionSnapshot,
      quantity: this.quantity.toString(),
      unitPrice: this.unitPrice.toString(),
      taxRate: this.taxRate.toString(),
      lineSubtotal: this.lineSubtotal.toString(),
      lineTax: this.lineTax.toString(),
      lineTotal: this.lineTotal.toString(),
    };
  }
}
