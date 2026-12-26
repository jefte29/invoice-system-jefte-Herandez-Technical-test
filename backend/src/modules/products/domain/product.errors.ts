import { DomainError, ResourceInUseError } from '../../../shared/domain/errors/domain.error';

export class ProductNotFoundError extends DomainError {
  constructor(id: string) {
    super('PRODUCT_NOT_FOUND', `No existe un producto/servicio con id ${id}.`, 404);
  }
}

export class DuplicateProductCodeError extends DomainError {
  constructor(code: string) {
    super('DUPLICATE_PRODUCT_CODE', `Ya existe un producto/servicio con código ${code}.`, 409);
  }
}

export class ProductInUseError extends ResourceInUseError {
  constructor(id: string) {
    super(
      `No se puede eliminar el producto/servicio ${id} porque está incluido en líneas de factura.`,
      'RESOURCE_IN_USE',
    );
  }
}
