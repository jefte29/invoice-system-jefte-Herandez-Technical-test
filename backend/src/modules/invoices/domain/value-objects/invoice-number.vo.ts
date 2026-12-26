import { InvalidInvoiceDataError } from '../errors/invoice.errors';

const INVOICE_NUMBER_REGEX = /^INV-(\d{4})-(\d{6})$/;

export class InvoiceNumber {
  private constructor(
    public readonly year: number,
    public readonly sequence: number,
  ) {}

  static fromParts(year: number, sequence: number): InvoiceNumber {
    if (!Number.isInteger(year) || year < 1900 || year > 9999) {
      throw new InvalidInvoiceDataError('El año de la numeración de factura no es válido.');
    }
    if (!Number.isInteger(sequence) || sequence < 1 || sequence > 999999) {
      throw new InvalidInvoiceDataError(
        'El consecutivo de la factura debe estar entre 1 y 999999.',
      );
    }
    return new InvoiceNumber(year, sequence);
  }

  static parse(value: string): InvoiceNumber {
    const match = INVOICE_NUMBER_REGEX.exec(value.trim());
    if (!match) {
      throw new InvalidInvoiceDataError(
        'El número de factura debe cumplir el formato INV-AAAA-000001.',
      );
    }
    return InvoiceNumber.fromParts(Number(match[1]), Number(match[2]));
  }

  format(): string {
    return `INV-${this.year}-${String(this.sequence).padStart(6, '0')}`;
  }

  toString(): string {
    return this.format();
  }

  equals(other: InvoiceNumber): boolean {
    return this.year === other.year && this.sequence === other.sequence;
  }
}
