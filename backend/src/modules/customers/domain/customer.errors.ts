import { DomainError, ResourceInUseError } from '../../../shared/domain/errors/domain.error';

export class CustomerNotFoundError extends DomainError {
  constructor(id: string) {
    super('CUSTOMER_NOT_FOUND', `No existe un cliente con id ${id}.`, 404);
  }
}

export class DuplicateTaxIdError extends DomainError {
  constructor(taxId: string) {
    super('DUPLICATE_TAX_ID', `Ya existe un cliente con identificación fiscal ${taxId}.`, 409);
  }
}

export class CustomerInUseError extends ResourceInUseError {
  constructor(id: string) {
    super(
      `No se puede eliminar el cliente ${id} porque tiene facturas asociadas.`,
      'RESOURCE_IN_USE',
    );
  }
}
