import { DomainError, ResourceInUseError } from '../../../shared/domain/errors/domain.error';

export class ProductNotFoundError extends DomainError {
  constructor(_id: string) {
    super('PRODUCT_NOT_FOUND', 'No se encontró el producto solicitado.', 404);
  }
}

export class DuplicateProductCodeError extends DomainError {
  constructor(_code: string) {
    super(
      'DUPLICATE_PRODUCT_CODE',
      'Ya existe un producto registrado con este código.',
      409,
    );
  }
}

export class ProductInUseError extends ResourceInUseError {
  constructor(_id: string) {
    super(
      'No es posible eliminar este producto porque está incluido en una o más facturas.',
      'RESOURCE_IN_USE',
    );
  }
}
