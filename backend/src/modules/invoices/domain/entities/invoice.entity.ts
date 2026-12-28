import {
  assertValidDateOnly,
  extractYearFromDateOnly,
  getTodayInBusinessTimezone,
} from '../../../../shared/domain/date-only';
import { ValidationDomainError } from '../../../../shared/domain/errors/domain.error';
import { Money } from '../../../../shared/domain/value-objects/money.vo';
import { InvoiceEvent, InvoiceStatus } from '../enums/invoice-status.enum';
import {
  InvalidInvoiceDataError,
  InvoiceNotEditableError,
} from '../errors/invoice.errors';
import { InvoiceStateMachine } from '../services/invoice-state-machine';
import { InvoiceLine, InvoiceLineSnapshot } from '../value-objects/invoice-line.vo';
import { InvoiceNumber } from '../value-objects/invoice-number.vo';

export interface CustomerSnapshot {
  customerId: string;
  customerNameSnapshot: string;
  customerTaxIdSnapshot: string;
  customerAddressSnapshot: string;
}

export interface InvoiceProps {
  id: string;
  customerId: string;
  number: InvoiceNumber | null;
  status: InvoiceStatus;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  customerNameSnapshot: string;
  customerTaxIdSnapshot: string;
  customerAddressSnapshot: string;
  lines: InvoiceLine[];
  subtotal: Money;
  taxTotal: Money;
  total: Money;
  issuedAt: Date | null;
  paidAt: Date | null;
  cancelledAt: Date | null;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceSnapshot {
  id: string;
  customerId: string;
  number: string | null;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  customerNameSnapshot: string;
  customerTaxIdSnapshot: string;
  customerAddressSnapshot: string;
  lines: InvoiceLineSnapshot[];
  subtotal: string;
  taxTotal: string;
  total: string;
  issuedAt: Date | null;
  paidAt: Date | null;
  cancelledAt: Date | null;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Invoice {
  private constructor(private props: InvoiceProps) {}

  static createDraft(params: {
    id: string;
    customer: CustomerSnapshot;
    issueDate: string;
    dueDate: string;
    lines: InvoiceLine[];
  }): Invoice {
    const issueDate = assertValidDateOnly(params.issueDate);
    const dueDate = assertValidDateOnly(params.dueDate);
    Invoice.assertDatesValid(issueDate, dueDate);
    Invoice.assertHasLines(params.lines);

    const now = new Date();
    const totals = Invoice.calculateTotals(params.lines);

    return new Invoice({
      id: params.id,
      customerId: params.customer.customerId,
      number: null,
      status: InvoiceStatus.BORRADOR,
      issueDate,
      dueDate,
      customerNameSnapshot: params.customer.customerNameSnapshot,
      customerTaxIdSnapshot: params.customer.customerTaxIdSnapshot,
      customerAddressSnapshot: params.customer.customerAddressSnapshot,
      lines: [...params.lines],
      subtotal: totals.subtotal,
      taxTotal: totals.taxTotal,
      total: totals.total,
      issuedAt: null,
      paidAt: null,
      cancelledAt: null,
      cancellationReason: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  static reconstitute(props: InvoiceProps): Invoice {
    return new Invoice({
      ...props,
      lines: [...props.lines],
    });
  }

  updateDraft(params: {
    customer?: CustomerSnapshot;
    issueDate?: string;
    dueDate?: string;
    lines?: InvoiceLine[];
  }): void {
    this.assertEditable();

    const nextIssueDate =
      params.issueDate !== undefined
        ? assertValidDateOnly(params.issueDate)
        : this.props.issueDate;
    const nextDueDate =
      params.dueDate !== undefined
        ? assertValidDateOnly(params.dueDate)
        : this.props.dueDate;

    Invoice.assertDatesValid(nextIssueDate, nextDueDate);

    if (params.lines !== undefined) {
      Invoice.assertHasLines(params.lines);
      this.props.lines = [...params.lines];
      this.recalculateTotals();
    }

    if (params.customer !== undefined) {
      this.props.customerId = params.customer.customerId;
      this.props.customerNameSnapshot = params.customer.customerNameSnapshot;
      this.props.customerTaxIdSnapshot = params.customer.customerTaxIdSnapshot;
      this.props.customerAddressSnapshot = params.customer.customerAddressSnapshot;
    }

    this.props.issueDate = nextIssueDate;
    this.props.dueDate = nextDueDate;
    this.props.updatedAt = new Date();
  }

  getIssueYear(): number {
    return extractYearFromDateOnly(this.props.issueDate);
  }

  assertCanIssue(now: Date = new Date()): void {
    InvoiceStateMachine.transition(this.props.status, InvoiceEvent.EMITIR);
    Invoice.assertHasLines(this.props.lines);
    Invoice.assertDatesValid(this.props.issueDate, this.props.dueDate);

    const todayInPanama = getTodayInBusinessTimezone(now);
    if (this.props.issueDate > todayInPanama) {
      throw new InvalidInvoiceDataError(
        'Verifica las fechas de emisión y vencimiento de la factura.',
        400,
        'INVALID_INVOICE_DATES',
      );
    }
  }

  issue(number: InvoiceNumber, now: Date = new Date()): void {
    this.assertCanIssue(now);
    const expectedYear = this.getIssueYear();
    if (number.year !== expectedYear) {
      throw new InvalidInvoiceDataError(
        `El año del número de factura (${number.year}) no coincide con el año de issueDate (${expectedYear}).`,
      );
    }
    this.props.status = InvoiceStateMachine.transition(this.props.status, InvoiceEvent.EMITIR);
    this.props.number = number;
    this.props.issuedAt = now;
    this.props.updatedAt = now;
  }

  markAsPaid(now: Date = new Date()): void {
    this.props.status = InvoiceStateMachine.transition(this.props.status, InvoiceEvent.PAGAR);
    this.props.paidAt = now;
    this.props.updatedAt = now;
  }

  cancel(reason: string | null | undefined, now: Date = new Date()): void {
    const nextStatus = InvoiceStateMachine.transition(
      this.props.status,
      InvoiceEvent.ANULAR,
    );
    const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
    if (!trimmedReason) {
      throw new ValidationDomainError(
        'Indica el motivo de anulación de la factura.',
        'CANCELLATION_REASON_REQUIRED',
      );
    }
    if (trimmedReason.length > 300) {
      throw new InvalidInvoiceDataError(
        'El motivo de anulación no puede superar los 300 caracteres.',
      );
    }
    this.props.status = nextStatus;
    this.props.cancellationReason = trimmedReason;
    this.props.cancelledAt = now;
    this.props.updatedAt = now;
  }

  private assertEditable(): void {
    if (this.props.status !== InvoiceStatus.BORRADOR) {
      throw new InvoiceNotEditableError(this.props.status);
    }
  }

  private recalculateTotals(): void {
    const totals = Invoice.calculateTotals(this.props.lines);
    this.props.subtotal = totals.subtotal;
    this.props.taxTotal = totals.taxTotal;
    this.props.total = totals.total;
  }

  private static assertDatesValid(issueDate: string, dueDate: string): void {
    if (dueDate < issueDate) {
      throw new InvalidInvoiceDataError(
        'Verifica las fechas de emisión y vencimiento de la factura.',
        400,
        'INVALID_INVOICE_DATES',
      );
    }
  }

  private static assertHasLines(lines: InvoiceLine[]): void {
    if (lines.length === 0) {
      throw new InvalidInvoiceDataError(
        'Agrega al menos un producto o servicio antes de guardar la factura.',
        400,
        'INVOICE_LINES_REQUIRED',
      );
    }
  }

  private static calculateTotals(lines: InvoiceLine[]): {
    subtotal: Money;
    taxTotal: Money;
    total: Money;
  } {
    const subtotal = lines.reduce((acc, line) => acc.add(line.lineSubtotal), Money.zero());
    const taxTotal = lines.reduce((acc, line) => acc.add(line.lineTax), Money.zero());
    const total = subtotal.add(taxTotal);
    return { subtotal, taxTotal, total };
  }

  get id(): string {
    return this.props.id;
  }
  get customerId(): string {
    return this.props.customerId;
  }
  get number(): InvoiceNumber | null {
    return this.props.number;
  }
  get status(): InvoiceStatus {
    return this.props.status;
  }
  get issueDate(): string {
    return this.props.issueDate;
  }
  get dueDate(): string {
    return this.props.dueDate;
  }
  get lines(): readonly InvoiceLine[] {
    return this.props.lines;
  }
  get subtotal(): Money {
    return this.props.subtotal;
  }
  get taxTotal(): Money {
    return this.props.taxTotal;
  }
  get total(): Money {
    return this.props.total;
  }
  get cancellationReason(): string | null {
    return this.props.cancellationReason;
  }

  toSnapshot(): InvoiceSnapshot {
    return {
      id: this.props.id,
      customerId: this.props.customerId,
      number: this.props.number ? this.props.number.format() : null,
      status: this.props.status,
      issueDate: this.props.issueDate,
      dueDate: this.props.dueDate,
      customerNameSnapshot: this.props.customerNameSnapshot,
      customerTaxIdSnapshot: this.props.customerTaxIdSnapshot,
      customerAddressSnapshot: this.props.customerAddressSnapshot,
      lines: this.props.lines.map((line) => line.toSnapshot()),
      subtotal: this.props.subtotal.toString(),
      taxTotal: this.props.taxTotal.toString(),
      total: this.props.total.toString(),
      issuedAt: this.props.issuedAt,
      paidAt: this.props.paidAt,
      cancelledAt: this.props.cancelledAt,
      cancellationReason: this.props.cancellationReason,
      createdAt: this.props.createdAt,
      updatedAt: this.props.updatedAt,
    };
  }
}
