import { InvoiceStatus } from '../enums/invoice-status.enum';
import {
  InvalidInvoiceDataError,
  InvalidInvoiceTransitionError,
} from '../errors/invoice.errors';
import { InvoiceLine } from '../value-objects/invoice-line.vo';
import { InvoiceNumber } from '../value-objects/invoice-number.vo';
import { Invoice } from './invoice.entity';

const SAMPLE_CUSTOMER = {
  customerId: '11111111-1111-4111-8111-111111111101',
  customerNameSnapshot: 'Davey Resource Group Panamá S.A.',
  customerTaxIdSnapshot: '155700123-2-2026',
  customerAddressSnapshot: 'Ciudad del Saber, Panamá',
};

function makeLine(overrides?: Partial<Parameters<typeof InvoiceLine.create>[0]>) {
  return InvoiceLine.create({
    productId: '22222222-2222-4222-8222-222222222201',
    productCodeSnapshot: 'SRV-CONS-01',
    productNameSnapshot: 'Consultoría Técnica Forestal',
    descriptionSnapshot: 'Hora técnica',
    quantity: '1.000',
    unitPrice: '100.00',
    taxRate: '7.00',
    ...overrides,
  });
}

describe('Invoice Aggregate Root', () => {
  it('calcula una línea sin impuesto (0%)', () => {
    const invoice = Invoice.createDraft({
      id: '33333333-3333-4333-8333-333333333301',
      customer: SAMPLE_CUSTOMER,
      issueDate: '2026-12-26',
      dueDate: '2027-01-25',
      lines: [makeLine({ quantity: '2.000', unitPrice: '50.00', taxRate: '0.00' })],
    });

    expect(invoice.status).toBe(InvoiceStatus.BORRADOR);
    expect(invoice.number).toBeNull();
    expect(invoice.subtotal.toString()).toBe('100.00');
    expect(invoice.taxTotal.toString()).toBe('0.00');
    expect(invoice.total.toString()).toBe('100.00');
  });

  it('redondea cada línea con ROUND_HALF_UP y suma tasas distintas', () => {
    const line1 = makeLine({ quantity: '3', unitPrice: '19.99', taxRate: '7' });
    // 59.97 * 0.07 = 4.1979 -> 4.20
    const line2 = makeLine({ quantity: '2.500', unitPrice: '85.00', taxRate: '7' });
    // 212.50 * 0.07 = 14.875 -> 14.88 (exact half-cent ROUND_HALF_UP)
    const line3 = makeLine({ quantity: '1.500', unitPrice: '20.00', taxRate: '10' });
    // 30.00 * 0.10 = 3.00

    const invoice = Invoice.createDraft({
      id: '33333333-3333-4333-8333-333333333302',
      customer: SAMPLE_CUSTOMER,
      issueDate: '2026-12-26',
      dueDate: '2027-01-25',
      lines: [line1, line2, line3],
    });

    expect(line1.lineTax.toString()).toBe('4.20');
    expect(line2.lineTax.toString()).toBe('14.88');
    expect(line3.lineTax.toString()).toBe('3.00');
    expect(invoice.subtotal.toString()).toBe('302.47');
    expect(invoice.taxTotal.toString()).toBe('22.08');
    expect(invoice.total.toString()).toBe('324.55');
  });

  it('rechaza facturas sin líneas o con vencimiento anterior a emisión', () => {
    expect(() =>
      Invoice.createDraft({
        id: 'id-1',
        customer: SAMPLE_CUSTOMER,
        issueDate: '2026-12-26',
        dueDate: '2026-12-30',
        lines: [],
      }),
    ).toThrow('Agrega al menos un producto o servicio antes de guardar la factura.');

    expect(() =>
      Invoice.createDraft({
        id: 'id-2',
        customer: SAMPLE_CUSTOMER,
        issueDate: '2026-12-26',
        dueDate: '2026-12-20',
        lines: [makeLine()],
      }),
    ).toThrow('Verifica las fechas de emisión y vencimiento de la factura.');
  });

  it('permite transiciones válidas BORRADOR -> EMITIDA -> PAGADA y guarda motivo al anular', () => {
    const now = new Date('2026-12-26T18:00:00.000Z');
    const invoice1 = Invoice.createDraft({
      id: 'id-1',
      customer: SAMPLE_CUSTOMER,
      issueDate: '2026-12-26',
      dueDate: '2027-01-25',
      lines: [makeLine()],
    });

    invoice1.issue(InvoiceNumber.fromParts(2026, 1), now);
    expect(invoice1.status).toBe(InvoiceStatus.EMITIDA);
    expect(invoice1.number?.format()).toBe('INV-2026-000001');

    invoice1.markAsPaid(now);
    expect(invoice1.status).toBe(InvoiceStatus.PAGADA);

    const invoice2 = Invoice.createDraft({
      id: 'id-2',
      customer: SAMPLE_CUSTOMER,
      issueDate: '2026-12-26',
      dueDate: '2027-01-25',
      lines: [makeLine()],
    });
    invoice2.issue(InvoiceNumber.fromParts(2026, 2), now);
    invoice2.cancel('  Cliente solicitó refacturación  ', now);
    expect(invoice2.status).toBe(InvoiceStatus.ANULADA);
    expect(invoice2.cancellationReason).toBe('Cliente solicitó refacturación');
  });

  it('rechaza transiciones inválidas y edición fuera de BORRADOR', () => {
    const now = new Date('2026-12-26T18:00:00.000Z');
    const draft = Invoice.createDraft({
      id: 'id-1',
      customer: SAMPLE_CUSTOMER,
      issueDate: '2026-12-26',
      dueDate: '2027-01-25',
      lines: [makeLine()],
    });

    expect(() => draft.markAsPaid(now)).toThrow(
      'No es posible registrar el pago de una factura que todavía no ha sido emitida.',
    );
    expect(() => draft.cancel('motivo', now)).toThrow(InvalidInvoiceTransitionError);

    draft.issue(InvoiceNumber.fromParts(2026, 1), now);
    expect(() => draft.updateDraft({ dueDate: '2027-02-01' })).toThrow(
      'Esta factura ya fue emitida y no permite modificaciones.',
    );
    expect(() => draft.issue(InvoiceNumber.fromParts(2026, 2), now)).toThrow(
      'Esta factura ya fue emitida y tiene un número asignado.',
    );

    draft.markAsPaid(now);
    expect(() => draft.markAsPaid(now)).toThrow('Esta factura ya se encuentra pagada.');
    expect(() => draft.cancel('ya pagada', now)).toThrow(
      'No es posible anular una factura que ya ha sido pagada.',
    );
    expect(() => draft.updateDraft({ dueDate: '2027-02-01' })).toThrow(
      'Esta factura ya fue pagada y no permite modificaciones.',
    );
  });

  it('requiere motivo no vacío para anular una factura emitida', () => {
    const now = new Date('2026-12-26T18:00:00.000Z');
    const invoice = Invoice.createDraft({
      id: 'id-cancel-reason',
      customer: SAMPLE_CUSTOMER,
      issueDate: '2026-12-26',
      dueDate: '2027-01-25',
      lines: [makeLine()],
    });
    invoice.issue(InvoiceNumber.fromParts(2026, 1), now);

    expect(() => invoice.cancel('   ', now)).toThrow(
      'Indica el motivo de anulación de la factura.',
    );
    invoice.cancel('Cliente solicitó corrección.', now);
    expect(() => invoice.updateDraft({ dueDate: '2027-02-01' })).toThrow(
      'Esta factura está anulada y no permite modificaciones.',
    );
  });

  it('bloquea emitir una factura con issueDate futura en America/Panama', () => {
    const now = new Date('2026-12-26T18:00:00.000Z'); // 2026-12-26 13:00 en Panamá
    const futureDraft = Invoice.createDraft({
      id: 'id-future',
      customer: SAMPLE_CUSTOMER,
      issueDate: '2026-12-27',
      dueDate: '2027-01-25',
      lines: [makeLine()],
    });

    expect(() => futureDraft.issue(InvoiceNumber.fromParts(2026, 1), now)).toThrow(
      InvalidInvoiceDataError,
    );
  });

  it('rechaza número cuyo año no coincide con issueDate', () => {
    const now = new Date('2026-12-26T18:00:00.000Z');
    const draft = Invoice.createDraft({
      id: 'id-year',
      customer: SAMPLE_CUSTOMER,
      issueDate: '2025-12-31',
      dueDate: '2026-01-30',
      lines: [makeLine()],
    });

    expect(() => draft.issue(InvoiceNumber.fromParts(2026, 1), now)).toThrow(
      InvalidInvoiceDataError,
    );
  });
});
