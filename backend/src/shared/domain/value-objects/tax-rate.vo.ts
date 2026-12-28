import Decimal from 'decimal.js';
import { AppDecimal, DecimalValue, parseStrictDecimal } from '../decimal';
import { ValidationDomainError } from '../errors/domain.error';

export const ALLOWED_ITBMS_RATES = ['0.00', '7.00', '10.00', '15.00'] as const;

export class TaxRate {
  private readonly percentageValue: DecimalValue;

  private constructor(percentageValue: DecimalValue) {
    this.percentageValue = percentageValue.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }

  static from(input: string | DecimalValue): TaxRate {
    let decimal: DecimalValue;
    try {
      decimal = parseStrictDecimal(input, 'taxRate');
    } catch {
      throw new ValidationDomainError(
        'Selecciona un porcentaje de ITBMS válido.',
        'INVALID_TAX_RATE',
      );
    }

    const formatted = decimal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
    if (
      !ALLOWED_ITBMS_RATES.includes(formatted as (typeof ALLOWED_ITBMS_RATES)[number]) ||
      !decimal.equals(new AppDecimal(formatted))
    ) {
      throw new ValidationDomainError(
        'Selecciona un porcentaje de ITBMS válido.',
        'INVALID_TAX_RATE',
      );
    }

    return new TaxRate(decimal);
  }

  toFactor(): DecimalValue {
    return this.percentageValue.dividedBy(100);
  }

  toDecimal(): DecimalValue {
    return this.percentageValue;
  }

  toString(): string {
    return this.percentageValue.toFixed(2);
  }

  equals(other: TaxRate): boolean {
    return this.percentageValue.equals(other.percentageValue);
  }
}
