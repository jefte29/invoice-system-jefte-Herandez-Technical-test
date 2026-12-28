import { DomainError, ResourceInUseError } from '../../../shared/domain/errors/domain.error';

export class CustomerNotFoundError extends DomainError {
  constructor(_id: string) {
    super('CUSTOMER_NOT_FOUND', 'No se encontró el cliente solicitado.', 404);
  }
}

export class DuplicateTaxIdError extends DomainError {
  constructor(_taxId: string) {
    super(
      'DUPLICATE_TAX_ID',
      'Ya existe un cliente registrado con esta identificación fiscal.',
      409,
    );
  }
}

export class CustomerInUseError extends ResourceInUseError {
  constructor(_id: string) {
    super(
      'No es posible eliminar este cliente porque tiene facturas asociadas.',
      'RESOURCE_IN_USE',
    );
  }
}
