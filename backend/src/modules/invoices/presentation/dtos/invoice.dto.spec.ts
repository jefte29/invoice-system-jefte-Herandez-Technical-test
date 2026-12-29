import { validate } from 'class-validator';
import {
  CancelInvoiceDto,
  CreateInvoiceDto,
  InvoiceLineInputDto,
} from './invoice.dto';

// Construye un DTO de factura válido y reemplaza los campos de solicitud indicados
function makeInvoiceDto(
  overrides: Partial<CreateInvoiceDto> = {},
): CreateInvoiceDto {
  return Object.assign(new CreateInvoiceDto(), {
    customerId: '11111111-1111-4111-8111-111111111111',
    issueDate: '2026-12-27',
    dueDate: '2027-01-27',
    lines: [
      Object.assign(new InvoiceLineInputDto(), {
        productId: '22222222-2222-4222-8222-222222222222',
        quantity: '1.000',
      }),
    ],
    ...overrides,
  });
}

describe('Invoice request DTO validation messages', () => {
  it('uses the specific message when an invoice has no lines', async () => {
    const errors = await validate(makeInvoiceDto({ lines: [] }));
    const lineError = errors.find((error) => error.property === 'lines');

    expect(Object.values(lineError?.constraints ?? {})).toContain(
      'Agrega al menos un producto o servicio antes de guardar la factura.',
    );
  });

  it('rejects zero quantity with the specific amount rule', async () => {
    const lines = [
      Object.assign(new InvoiceLineInputDto(), {
        productId: '22222222-2222-4222-8222-222222222222',
        quantity: '0.000',
      }),
    ];
    const errors = await validate(makeInvoiceDto({ lines }));
    const lineError = errors.find((error) => error.property === 'lines');
    const quantityError = lineError?.children?.[0]?.children?.find(
      (error) => error.property === 'quantity',
    );

    expect(Object.values(quantityError?.constraints ?? {})).toContain(
      'La cantidad debe ser mayor que cero y tener como máximo tres decimales.',
    );
  });

  it('uses the common invoice date message for malformed dates', async () => {
    const errors = await validate(makeInvoiceDto({ issueDate: 'not-a-date' }));
    const dateError = errors.find((error) => error.property === 'issueDate');

    expect(Object.values(dateError?.constraints ?? {})).toContain(
      'Verifica las fechas de emisión y vencimiento de la factura.',
    );
  });

  it('requires a non-blank cancellation reason', async () => {
    const missingErrors = await validate(new CancelInvoiceDto());
    const missingReasonError = missingErrors.find(
      (error) => error.property === 'reason',
    );

    expect(Object.values(missingReasonError?.constraints ?? {})).toContain(
      'Indica el motivo de anulación de la factura.',
    );

    const blankErrors = await validate(
      Object.assign(new CancelInvoiceDto(), { reason: '   ' }),
    );
    const blankReasonError = blankErrors.find((error) => error.property === 'reason');

    expect(Object.values(blankReasonError?.constraints ?? {})).toContain(
      'Indica el motivo de anulación de la factura.',
    );
  });
});
