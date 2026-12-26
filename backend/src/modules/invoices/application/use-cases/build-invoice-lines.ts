import { Product } from '../../../products/domain/product.entity';
import { ProductNotFoundError } from '../../../products/domain/product.errors';
import { InvalidInvoiceDataError } from '../../domain/errors/invoice.errors';
import { InvoiceLine } from '../../domain/value-objects/invoice-line.vo';

export interface DraftLineRequest {
  productId: string;
  quantity: string;
  unitPrice?: string;
  taxRate?: string;
}

export function buildInvoiceLines(
  requestedLines: DraftLineRequest[],
  catalogProducts: Product[],
): InvoiceLine[] {
  if (requestedLines.length === 0) {
    throw new InvalidInvoiceDataError('La factura debe tener al menos una línea de detalle.');
  }

  const productMap = new Map<string, Product>(
    catalogProducts.map((product) => [product.id, product]),
  );

  return requestedLines.map((line) => {
    const product = productMap.get(line.productId);
    if (!product) {
      throw new ProductNotFoundError(line.productId);
    }

    return InvoiceLine.create({
      productId: product.id,
      productCodeSnapshot: product.code,
      productNameSnapshot: product.name,
      descriptionSnapshot: product.description,
      quantity: line.quantity,
      unitPrice: line.unitPrice ?? product.unitPrice.toString(),
      taxRate: line.taxRate ?? product.taxRate.toString(),
    });
  });
}
