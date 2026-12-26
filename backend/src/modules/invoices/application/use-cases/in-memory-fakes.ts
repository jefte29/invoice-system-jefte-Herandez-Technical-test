import { Customer } from '../../../customers/domain/customer.entity';
import { CustomerRepository } from '../../../customers/application/customer.repository';
import { Product } from '../../../products/domain/product.entity';
import { ProductRepository } from '../../../products/application/product.repository';
import { Invoice } from '../../domain/entities/invoice.entity';
import {
  InvoiceRepository,
  ListInvoicesFilter,
  PaginatedInvoices,
} from '../ports/invoice.repository';

export class InMemoryCustomerRepository implements CustomerRepository {
  private readonly store = new Map<string, Customer>();

  seed(customer: Customer): void {
    this.store.set(customer.id, customer);
  }
  async findById(id: string): Promise<Customer | null> {
    return this.store.get(id) ?? null;
  }
  async findByTaxId(taxId: string): Promise<Customer | null> {
    return [...this.store.values()].find((c) => c.taxId === taxId) ?? null;
  }
  async findAll(): Promise<Customer[]> {
    return [...this.store.values()];
  }
  async save(customer: Customer): Promise<Customer> {
    this.store.set(customer.id, customer);
    return customer;
  }
  async update(customer: Customer): Promise<Customer> {
    this.store.set(customer.id, customer);
    return customer;
  }
  async delete(id: string): Promise<void> {
    this.store.delete(id);
  }
}

export class InMemoryProductRepository implements ProductRepository {
  private readonly store = new Map<string, Product>();

  seed(product: Product): void {
    this.store.set(product.id, product);
  }
  async findById(id: string): Promise<Product | null> {
    return this.store.get(id) ?? null;
  }
  async findByIds(ids: string[]): Promise<Product[]> {
    return ids.map((id) => this.store.get(id)).filter((p): p is Product => p !== undefined);
  }
  async findByCode(code: string): Promise<Product | null> {
    return [...this.store.values()].find((p) => p.code === code) ?? null;
  }
  async findAll(): Promise<Product[]> {
    return [...this.store.values()];
  }
  async save(product: Product): Promise<Product> {
    this.store.set(product.id, product);
    return product;
  }
  async update(product: Product): Promise<Product> {
    this.store.set(product.id, product);
    return product;
  }
  async delete(id: string): Promise<void> {
    this.store.delete(id);
  }
}

export class InMemoryInvoiceRepository implements InvoiceRepository {
  readonly store = new Map<string, Invoice>();

  async findById(id: string): Promise<Invoice | null> {
    return this.store.get(id) ?? null;
  }
  async findPaginated(filter: ListInvoicesFilter): Promise<PaginatedInvoices> {
    let items = [...this.store.values()];
    if (filter.status) items = items.filter((i) => i.status === filter.status);
    if (filter.customerId) items = items.filter((i) => i.customerId === filter.customerId);
    const totalItems = items.length;
    const start = (filter.page - 1) * filter.pageSize;
    return {
      items: items.slice(start, start + filter.pageSize),
      page: filter.page,
      pageSize: filter.pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / filter.pageSize),
    };
  }
  async save(invoice: Invoice): Promise<Invoice> {
    this.store.set(invoice.id, invoice);
    return invoice;
  }
  async update(invoice: Invoice): Promise<Invoice> {
    this.store.set(invoice.id, invoice);
    return invoice;
  }
}
