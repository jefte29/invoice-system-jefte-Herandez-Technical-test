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

export class InvoiceStateMachine {
  static canTransition(current: InvoiceStatus, event: InvoiceEvent): boolean {
    return TRANSITION_TABLE[current][event] !== undefined;
  }

  static transition(current: InvoiceStatus, event: InvoiceEvent): InvoiceStatus {
    const next = TRANSITION_TABLE[current][event];
    if (!next) {
      throw new InvalidInvoiceTransitionError(
        `${EVENT_MESSAGES[event]} (Estado actual: ${current}).`,
      );
    }
    return next;
  }
}
