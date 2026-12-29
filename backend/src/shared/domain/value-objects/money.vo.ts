import Decimal from 'decimal.js';
import { AppDecimal, DecimalValue, parseStrictDecimal } from '../decimal';
import { ValidationDomainError } from '../errors/domain.error';

export const DEFAULT_CURRENCY = 'USD';

// Mayor valor que admiten las columnas DECIMAL(12,2)
const MAX_AMOUNT = '9999999999.99';

export class Money {
  private readonly value: DecimalValue;

  private constructor(value: DecimalValue) {
    this.value = value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    if (this.value.greaterThan(MAX_AMOUNT)) {
      throw new ValidationDomainError(
        'El importe supera el máximo permitido (9999999999.99).',
        'AMOUNT_OUT_OF_RANGE',
      );
    }
  }

  static from(input: string | DecimalValue, fieldName = 'monto'): Money {
    let decimal: DecimalValue;
    try {
      decimal = parseStrictDecimal(input, fieldName);
    } catch {
      throw new ValidationDomainError(
        `${fieldName} debe ser un importe decimal válido.`,
        'INVALID_AMOUNT',
      );
    }
    if (decimal.isNegative()) {
      if (fieldName === 'unitPrice') {
        throw new ValidationDomainError(
          'El precio del producto debe ser mayor o igual a cero.',
          'NEGATIVE_PRICE',
        );
      }
      throw new ValidationDomainError(
        `${fieldName} no puede ser negativo.`,
        'NEGATIVE_AMOUNT',
      );
    }
    return new Money(decimal);
  }

  static zero(): Money {
    return new Money(new AppDecimal(0));
  }

  add(other: Money): Money {
    return new Money(this.value.plus(other.value));
  }

  multiplyByDecimal(factor: DecimalValue): Money {
    const result = this.value.times(factor);
    if (result.isNegative()) {
      throw new ValidationDomainError(
        'El resultado monetario no puede ser negativo.',
        'NEGATIVE_CALCULATION_RESULT',
      );
    }
    return new Money(result);
  }

  toDecimal(): DecimalValue {
    return this.value;
  }

  toString(): string {
    return this.value.toFixed(2);
  }

  equals(other: Money): boolean {
    return this.value.equals(other.value);
  }
}
