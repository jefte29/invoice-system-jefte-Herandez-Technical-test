import { DecimalValue, parseStrictDecimal } from '../../../../shared/domain/decimal';
import { InvalidInvoiceDataError } from '../errors/invoice.errors';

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
