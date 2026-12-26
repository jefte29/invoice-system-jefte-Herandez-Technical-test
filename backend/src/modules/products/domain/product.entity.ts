import { ValidationDomainError } from '../../../shared/domain/errors/domain.error';
import { Money } from '../../../shared/domain/value-objects/money.vo';
import { TaxRate } from '../../../shared/domain/value-objects/tax-rate.vo';

export interface ProductProps {
  id: string;
  code: string;
  name: string;
  description: string | null;
  unitPrice: Money;
  taxRate: TaxRate;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductSnapshot {
  id: string;
  code: string;
  name: string;
  description: string | null;
  unitPrice: string;
  taxRate: string;
  createdAt: Date;
  updatedAt: Date;
}

export class Product {
  private constructor(private props: ProductProps) {}

  static create(params: {
    id: string;
    code: string;
    name: string;
    description?: string | null;
    unitPrice: string;
    taxRate: string;
  }): Product {
    const now = new Date();
    const product = new Product({
      id: params.id,
      code: params.code.trim().toUpperCase(),
      name: params.name.trim(),
      description: params.description?.trim() ? params.description.trim() : null,
      unitPrice: Money.from(params.unitPrice, 'unitPrice'),
      taxRate: TaxRate.from(params.taxRate),
      createdAt: now,
      updatedAt: now,
    });
    product.assertInvariants();
    return product;
  }

  static reconstitute(props: ProductProps): Product {
    return new Product({ ...props });
  }

  update(params: {
    code?: string;
    name?: string;
    description?: string | null;
    unitPrice?: string;
    taxRate?: string;
  }): void {
    if (params.code !== undefined) this.props.code = params.code.trim().toUpperCase();
    if (params.name !== undefined) this.props.name = params.name.trim();
    if (params.description !== undefined) {
      this.props.description = params.description?.trim() ? params.description.trim() : null;
    }
    if (params.unitPrice !== undefined) {
      this.props.unitPrice = Money.from(params.unitPrice, 'unitPrice');
    }
    if (params.taxRate !== undefined) {
      this.props.taxRate = TaxRate.from(params.taxRate);
    }
    this.props.updatedAt = new Date();
    this.assertInvariants();
  }

  private assertInvariants(): void {
    if (!this.props.code) {
      throw new ValidationDomainError('El código del producto/servicio es obligatorio.');
    }
    if (!this.props.name) {
      throw new ValidationDomainError('El nombre del producto/servicio es obligatorio.');
    }
  }

  get id(): string {
    return this.props.id;
  }
  get code(): string {
    return this.props.code;
  }
  get name(): string {
    return this.props.name;
  }
  get description(): string | null {
    return this.props.description;
  }
  get unitPrice(): Money {
    return this.props.unitPrice;
  }
  get taxRate(): TaxRate {
    return this.props.taxRate;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  toSnapshot(): ProductSnapshot {
    return {
      id: this.props.id,
      code: this.props.code,
      name: this.props.name,
      description: this.props.description,
      unitPrice: this.props.unitPrice.toString(),
      taxRate: this.props.taxRate.toString(),
      createdAt: this.props.createdAt,
      updatedAt: this.props.updatedAt,
    };
  }
}
