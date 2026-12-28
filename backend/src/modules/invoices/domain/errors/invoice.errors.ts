import { DomainError } from '../../../../shared/domain/errors/domain.error';
import { InvoiceStatus } from '../enums/invoice-status.enum';

export class InvoiceNotFoundError extends DomainError {
  constructor(_id: string) {
    super('INVOICE_NOT_FOUND', 'No se encontró la factura solicitada.', 404);
  }
}

/** Identifica que el cliente seleccionado para una factura ya no existe. */
export class InvoiceCustomerNotFoundError extends DomainError {
  constructor(_customerId: string) {
    super(
      'CUSTOMER_NOT_FOUND',
      'El cliente seleccionado no se encuentra registrado.',
      404,
    );
  }
}

/** Identifica que un producto solicitado para una línea de factura no existe. */
export class InvoiceProductNotFoundError extends DomainError {
  constructor(_productId: string) {
    super(
      'PRODUCT_NOT_FOUND',
      'Uno de los productos seleccionados no se encuentra registrado.',
      404,
    );
  }
}

export class InvalidInvoiceTransitionError extends DomainError {
  constructor(message: string) {
    super('INVALID_INVOICE_TRANSITION', message, 409);
  }
}

export class InvoiceNotEditableError extends DomainError {
  constructor(status: InvoiceStatus) {
    const messages: Record<InvoiceStatus, string> = {
      [InvoiceStatus.BORRADOR]: 'Solo se puede editar una factura en estado BORRADOR.',
      [InvoiceStatus.EMITIDA]: 'Esta factura ya fue emitida y no permite modificaciones.',
      [InvoiceStatus.PAGADA]: 'Esta factura ya fue pagada y no permite modificaciones.',
      [InvoiceStatus.ANULADA]: 'Esta factura está anulada y no permite modificaciones.',
    };
    super('INVOICE_NOT_EDITABLE', messages[status], 409);
  }
}

export class InvalidInvoiceDataError extends DomainError {
  constructor(
    message: string,
    statusHint = 422,
    code = 'INVALID_INVOICE_DATA',
  ) {
    super(code, message, statusHint);
  }
}
