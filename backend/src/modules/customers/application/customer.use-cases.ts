import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Customer } from '../domain/customer.entity';
import {
  CustomerNotFoundError,
  DuplicateTaxIdError,
} from '../domain/customer.errors';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepository,
} from './customer.repository';

export interface CreateCustomerInput {
  name: string;
  taxId: string;
  email: string;
  address: string;
  phone: string;
}

export interface UpdateCustomerInput {
  id: string;
  name?: string;
  taxId?: string;
  email?: string;
  address?: string;
  phone?: string;
}

@Injectable()
export class CreateCustomerUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customers: CustomerRepository,
  ) {}

  async execute(input: CreateCustomerInput): Promise<Customer> {
    const existing = await this.customers.findByTaxId(input.taxId.trim());
    if (existing) {
      throw new DuplicateTaxIdError(input.taxId.trim());
    }
    const customer = Customer.create({
      id: randomUUID(),
      ...input,
    });
    return this.customers.save(customer);
  }
}

@Injectable()
export class GetCustomerByIdUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customers: CustomerRepository,
  ) {}

  async execute(id: string): Promise<Customer> {
    const customer = await this.customers.findById(id);
    if (!customer) {
      throw new CustomerNotFoundError(id);
    }
    return customer;
  }
}

@Injectable()
export class ListCustomersUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customers: CustomerRepository,
  ) {}

  async execute(): Promise<Customer[]> {
    return this.customers.findAll();
  }
}

@Injectable()
export class UpdateCustomerUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customers: CustomerRepository,
  ) {}

  async execute(input: UpdateCustomerInput): Promise<Customer> {
    const customer = await this.customers.findById(input.id);
    if (!customer) {
      throw new CustomerNotFoundError(input.id);
    }
    if (input.taxId && input.taxId.trim() !== customer.taxId) {
      const existing = await this.customers.findByTaxId(input.taxId.trim());
      if (existing && existing.id !== customer.id) {
        throw new DuplicateTaxIdError(input.taxId.trim());
      }
    }
    customer.update(input);
    return this.customers.update(customer);
  }
}

@Injectable()
export class DeleteCustomerUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customers: CustomerRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const customer = await this.customers.findById(id);
    if (!customer) {
      throw new CustomerNotFoundError(id);
    }
    await this.customers.delete(id);
  }
}
