import { DomainError } from '../../../../shared/domain/errors/domain.error';

export class InvoiceNotFoundError extends DomainError {
  constructor(id: string) {
    super('INVOICE_NOT_FOUND', `No existe una factura con id ${id}.`, 404);
  }
}

export class InvalidInvoiceTransitionError extends DomainError {
  constructor(message: string) {
    super('INVALID_INVOICE_TRANSITION', message, 409);
  }
}

export class InvoiceNotEditableError extends DomainError {
  constructor(status: string) {
    super(
      'INVOICE_NOT_EDITABLE',
      `Solo se puede editar una factura en estado BORRADOR (estado actual: ${status}).`,
      409,
    );
  }
}

export class InvalidInvoiceDataError extends DomainError {
  constructor(message: string) {
    super('INVALID_INVOICE_DATA', message, 422);
  }
}
