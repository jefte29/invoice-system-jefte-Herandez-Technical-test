import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Product } from '../domain/product.entity';
import {
  DuplicateProductCodeError,
  ProductNotFoundError,
} from '../domain/product.errors';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from './product.repository';

export interface CreateProductInput {
  code: string;
  name: string;
  description?: string | null;
  unitPrice: string;
  taxRate: string;
}

export interface UpdateProductInput {
  id: string;
  code?: string;
  name?: string;
  description?: string | null;
  unitPrice?: string;
  taxRate?: string;
}

@Injectable()
export class CreateProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY)
    private readonly products: ProductRepository,
  ) {}

  async execute(input: CreateProductInput): Promise<Product> {
    const normalizedCode = input.code.trim().toUpperCase();
    const existing = await this.products.findByCode(normalizedCode);
    if (existing) {
      throw new DuplicateProductCodeError(normalizedCode);
    }
    const product = Product.create({
      id: randomUUID(),
      ...input,
    });
    return this.products.save(product);
  }
}

@Injectable()
export class GetProductByIdUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY)
    private readonly products: ProductRepository,
  ) {}

  async execute(id: string): Promise<Product> {
    const product = await this.products.findById(id);
    if (!product) {
      throw new ProductNotFoundError(id);
    }
    return product;
  }
}

@Injectable()
export class ListProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY)
    private readonly products: ProductRepository,
  ) {}

  async execute(): Promise<Product[]> {
    return this.products.findAll();
  }
}

@Injectable()
export class UpdateProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY)
    private readonly products: ProductRepository,
  ) {}

  async execute(input: UpdateProductInput): Promise<Product> {
    const product = await this.products.findById(input.id);
    if (!product) {
      throw new ProductNotFoundError(input.id);
    }
    if (input.code) {
      const normalizedCode = input.code.trim().toUpperCase();
      if (normalizedCode !== product.code) {
        const existing = await this.products.findByCode(normalizedCode);
        if (existing && existing.id !== product.id) {
          throw new DuplicateProductCodeError(normalizedCode);
        }
      }
    }
    product.update(input);
    return this.products.update(product);
  }
}

@Injectable()
export class DeleteProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY)
    private readonly products: ProductRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const product = await this.products.findById(id);
    if (!product) {
      throw new ProductNotFoundError(id);
    }
    await this.products.delete(id);
  }
}
