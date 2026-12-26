import { Injectable } from '@nestjs/common';
import type { Customer as PrismaCustomer } from '@prisma/client';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { isPrismaKnownError } from '../../../shared/infrastructure/prisma/prisma-error.helper';
import { CustomerRepository } from '../application/customer.repository';
import { Customer } from '../domain/customer.entity';
import {
  CustomerInUseError,
  CustomerNotFoundError,
  DuplicateTaxIdError,
} from '../domain/customer.errors';

function toDomain(record: PrismaCustomer): Customer {
  return Customer.reconstitute({
    id: record.id,
    name: record.name,
    taxId: record.taxId,
    email: record.email,
    address: record.address,
    phone: record.phone,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });
}

@Injectable()
export class PrismaCustomerRepository implements CustomerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Customer | null> {
    const record = await this.prisma.customer.findUnique({ where: { id } });
    return record ? toDomain(record) : null;
  }

  async findByTaxId(taxId: string): Promise<Customer | null> {
    const record = await this.prisma.customer.findUnique({ where: { taxId } });
    return record ? toDomain(record) : null;
  }

  async findAll(): Promise<Customer[]> {
    const records = await this.prisma.customer.findMany({
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    return records.map(toDomain);
  }

  async save(customer: Customer): Promise<Customer> {
    const data = customer.toSnapshot();
    try {
      const created = await this.prisma.customer.create({ data });
      return toDomain(created);
    } catch (error) {
      if (isPrismaKnownError(error, 'P2002')) {
        throw new DuplicateTaxIdError(data.taxId);
      }
      throw error;
    }
  }

  async update(customer: Customer): Promise<Customer> {
    const data = customer.toSnapshot();
    try {
      const updated = await this.prisma.customer.update({
        where: { id: data.id },
        data: {
          name: data.name,
          taxId: data.taxId,
          email: data.email,
          address: data.address,
          phone: data.phone,
        },
      });
      return toDomain(updated);
    } catch (error) {
      if (isPrismaKnownError(error, 'P2002')) {
        throw new DuplicateTaxIdError(data.taxId);
      }
      if (isPrismaKnownError(error, 'P2025')) {
        throw new CustomerNotFoundError(data.id);
      }
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.prisma.customer.delete({ where: { id } });
    } catch (error) {
      if (isPrismaKnownError(error, 'P2003')) {
        throw new CustomerInUseError(id);
      }
      if (isPrismaKnownError(error, 'P2025')) {
        throw new CustomerNotFoundError(id);
      }
      throw error;
    }
  }
}
