import { DecimalValue, parseStrictDecimal } from '../../../../shared/domain/decimal';
import { InvalidInvoiceDataError } from '../errors/invoice.errors';

// Mayor valor que admite la columna DECIMAL(12,3)
const MAX_QUANTITY = '999999999.999';

export class Quantity {
  private readonly value: DecimalValue;

  private constructor(value: DecimalValue) {
    this.value = value;
  }

  static from(input: string | DecimalValue): Quantity {
    let decimal: DecimalValue;
    try {
      decimal = parseStrictDecimal(input, 'quantity');
    } catch {
      throw new InvalidInvoiceDataError(
        'La cantidad debe ser mayor que cero y tener como máximo tres decimales.',
        400,
        'INVALID_INVOICE_QUANTITY',
      );
    }

    if (decimal.lte(0)) {
      throw new InvalidInvoiceDataError(
        'La cantidad debe ser mayor que cero y tener como máximo tres decimales.',
        400,
        'INVALID_INVOICE_QUANTITY',
      );
    }

    if (decimal.decimalPlaces() > 3) {
      throw new InvalidInvoiceDataError(
        'La cantidad debe ser mayor que cero y tener como máximo tres decimales.',
        400,
        'INVALID_INVOICE_QUANTITY',
      );
    }

    if (decimal.greaterThan(MAX_QUANTITY)) {
      throw new InvalidInvoiceDataError(
        'La cantidad supera el máximo permitido (999999999.999).',
        400,
        'QUANTITY_OUT_OF_RANGE',
      );
    }

    return new Quantity(decimal);
  }

  toDecimal(): DecimalValue {
    return this.value;
  }

  toString(): string {
    return this.value.toFixed(3);
  }

  equals(other: Quantity): boolean {
    return this.value.equals(other.value);
  }
}
