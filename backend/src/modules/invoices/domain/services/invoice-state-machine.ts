import { InvoiceEvent, InvoiceStatus } from '../enums/invoice-status.enum';
import { InvalidInvoiceTransitionError } from '../errors/invoice.errors';

const TRANSITION_TABLE: Readonly<
  Record<InvoiceStatus, Partial<Record<InvoiceEvent, InvoiceStatus>>>
> = {
  [InvoiceStatus.BORRADOR]: {
    [InvoiceEvent.EMITIR]: InvoiceStatus.EMITIDA,
  },
  [InvoiceStatus.EMITIDA]: {
    [InvoiceEvent.PAGAR]: InvoiceStatus.PAGADA,
    [InvoiceEvent.ANULAR]: InvoiceStatus.ANULADA,
  },
  [InvoiceStatus.PAGADA]: {},
  [InvoiceStatus.ANULADA]: {},
};

const EVENT_MESSAGES: Record<InvoiceEvent, string> = {
  [InvoiceEvent.EMITIR]: 'Solo se puede emitir una factura en estado BORRADOR.',
  [InvoiceEvent.PAGAR]: 'Solo se puede pagar una factura en estado EMITIDA.',
  [InvoiceEvent.ANULAR]: 'Solo se puede anular una factura en estado EMITIDA.',
};

const INVALID_TRANSITION_MESSAGES: Partial<
  Record<InvoiceStatus, Partial<Record<InvoiceEvent, string>>>
> = {
  [InvoiceStatus.EMITIDA]: {
    [InvoiceEvent.EMITIR]: 'Esta factura ya fue emitida y tiene un número asignado.',
  },
  [InvoiceStatus.PAGADA]: {
    [InvoiceEvent.EMITIR]: 'Esta factura ya fue emitida y tiene un número asignado.',
    [InvoiceEvent.PAGAR]: 'Esta factura ya se encuentra pagada.',
    [InvoiceEvent.ANULAR]: 'No es posible anular una factura que ya ha sido pagada.',
  },
  [InvoiceStatus.ANULADA]: {
    [InvoiceEvent.EMITIR]: 'Esta factura ya fue emitida y tiene un número asignado.',
  },
  [InvoiceStatus.BORRADOR]: {
    [InvoiceEvent.PAGAR]:
      'No es posible registrar el pago de una factura que todavía no ha sido emitida.',
  },
};

export class InvoiceStateMachine {
  static canTransition(current: InvoiceStatus, event: InvoiceEvent): boolean {
    return TRANSITION_TABLE[current][event] !== undefined;
  }

  static transition(current: InvoiceStatus, event: InvoiceEvent): InvoiceStatus {
    const next = TRANSITION_TABLE[current][event];
    if (!next) {
      const message =
        INVALID_TRANSITION_MESSAGES[current]?.[event] ??
        `${EVENT_MESSAGES[event]} (Estado actual: ${current}).`;
      throw new InvalidInvoiceTransitionError(
        message,
      );
    }
    return next;
  }
}
