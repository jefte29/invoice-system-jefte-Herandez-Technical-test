import { Invoice } from '../../domain/entities/invoice.entity';

export const ISSUE_INVOICE_PORT = Symbol('ISSUE_INVOICE_PORT');

export interface IssueInvoicePort {
  /**
   * Emite una factura en estado BORRADOR dentro de una transacción atómica:
   * - Verifica estado BORRADOR y fecha de emisión no futura (America/Panama).
   * - Obtiene el consecutivo anual desde invoice_sequences con upsert atómico.
   * - Actualiza condicionalmente WHERE status = 'BORRADOR' AND number IS NULL.
   * - Si falla cualquier paso, revierte la transacción sin consumir número.
   */
  issueDraftWithNextNumber(invoiceId: string, now?: Date): Promise<Invoice>;
}
