import { Invoice } from '../../domain/entities/invoice.entity';
import { InvoiceStatus } from '../../domain/enums/invoice-status.enum';

export const INVOICE_REPOSITORY = Symbol('INVOICE_REPOSITORY');

export interface ListInvoicesFilter {
  page: number;
  pageSize: number;
  status?: InvoiceStatus;
  customerId?: string;
}

export interface PaginatedInvoices {
  items: Invoice[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface InvoiceRepository {
  findById(id: string): Promise<Invoice | null>;
  findPaginated(filter: ListInvoicesFilter): Promise<PaginatedInvoices>;
  save(invoice: Invoice): Promise<Invoice>;
  /**
   * Guarda los cambios solo si la factura sigue en `expectedStatus`, el estado con
   * el que se leyó; así una solicitud simultánea no sobrescribe a otra.
   */
  update(invoice: Invoice, expectedStatus: InvoiceStatus): Promise<Invoice>;
}
