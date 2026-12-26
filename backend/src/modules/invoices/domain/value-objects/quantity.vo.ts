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
      throw new InvalidInvoiceDataError('La cantidad debe ser un valor decimal válido.');
    }

    if (decimal.lte(0)) {
      throw new InvalidInvoiceDataError('La cantidad debe ser mayor que cero.');
    }

    if (decimal.decimalPlaces() > 3) {
      throw new InvalidInvoiceDataError(
        'La cantidad no puede tener más de tres decimales.',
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
