import { Injectable } from '@nestjs/common';
import type { Product as PrismaProduct } from '@prisma/client';
import { Money } from '../../../shared/domain/value-objects/money.vo';
import { TaxRate } from '../../../shared/domain/value-objects/tax-rate.vo';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { isPrismaKnownError } from '../../../shared/infrastructure/prisma/prisma-error.helper';
import { ProductRepository } from '../application/product.repository';
import { Product } from '../domain/product.entity';
import {
  DuplicateProductCodeError,
  ProductInUseError,
  ProductNotFoundError,
} from '../domain/product.errors';

function toDomain(record: PrismaProduct): Product {
  return Product.reconstitute({
    id: record.id,
    code: record.code,
    name: record.name,
    description: record.description,
    unitPrice: Money.from(record.unitPrice.toString(), 'unitPrice'),
    taxRate: TaxRate.from(record.taxRate.toString()),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });
}

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Product | null> {
    const record = await this.prisma.product.findUnique({ where: { id } });
    return record ? toDomain(record) : null;
  }

  async findByIds(ids: string[]): Promise<Product[]> {
    const uniqueIds = [...new Set(ids)];
    if (uniqueIds.length === 0) return [];
    const records = await this.prisma.product.findMany({
      where: { id: { in: uniqueIds } },
    });
    return records.map(toDomain);
  }

  async findByCode(code: string): Promise<Product | null> {
    const record = await this.prisma.product.findUnique({ where: { code } });
    return record ? toDomain(record) : null;
  }

  async findAll(): Promise<Product[]> {
    const records = await this.prisma.product.findMany({
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    return records.map(toDomain);
  }

  async save(product: Product): Promise<Product> {
    const data = product.toSnapshot();
    try {
      const created = await this.prisma.product.create({
        data: {
          id: data.id,
          code: data.code,
          name: data.name,
          description: data.description,
          unitPrice: data.unitPrice,
          taxRate: data.taxRate,
        },
      });
      return toDomain(created);
    } catch (error) {
      if (isPrismaKnownError(error, 'P2002')) {
        throw new DuplicateProductCodeError(data.code);
      }
      throw error;
    }
  }

  async update(product: Product): Promise<Product> {
    const data = product.toSnapshot();
    try {
      const updated = await this.prisma.product.update({
        where: { id: data.id },
        data: {
          code: data.code,
          name: data.name,
          description: data.description,
          unitPrice: data.unitPrice,
          taxRate: data.taxRate,
        },
      });
      return toDomain(updated);
    } catch (error) {
      if (isPrismaKnownError(error, 'P2002')) {
        throw new DuplicateProductCodeError(data.code);
      }
      if (isPrismaKnownError(error, 'P2025')) {
        throw new ProductNotFoundError(data.id);
      }
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.prisma.product.delete({ where: { id } });
    } catch (error) {
      if (isPrismaKnownError(error, 'P2003')) {
        throw new ProductInUseError(id);
      }
      if (isPrismaKnownError(error, 'P2025')) {
        throw new ProductNotFoundError(id);
      }
      throw error;
    }
  }
}
