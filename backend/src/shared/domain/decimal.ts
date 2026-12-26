import Decimal from 'decimal.js';

export const AppDecimal = Decimal.clone({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

export type DecimalValue = InstanceType<typeof AppDecimal>;

const DECIMAL_REGEX = /^-?\d+(?:\.\d+)?$/;

export function parseStrictDecimal(value: string | DecimalValue, fieldName: string): DecimalValue {
  if (typeof value !== 'string') {
    return value;
  }
  const normalized = value.trim();
  if (!DECIMAL_REGEX.test(normalized)) {
    throw new Error(`${fieldName} debe ser un número decimal válido.`);
  }
  return new AppDecimal(normalized);
}
