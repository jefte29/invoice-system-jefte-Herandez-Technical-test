import { ValidationDomainError } from './errors/domain.error';

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
export const BUSINESS_TIMEZONE = 'America/Panama';

export function assertValidDateOnly(value: string): string {
  const trimmed = value.trim();
  const match = DATE_ONLY_REGEX.exec(trimmed);
  if (!match) {
    throw new ValidationDomainError(
      'Verifica las fechas de emisión y vencimiento de la factura.',
      'INVALID_INVOICE_DATES',
    );
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));

  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new ValidationDomainError(
      'Verifica las fechas de emisión y vencimiento de la factura.',
      'INVALID_INVOICE_DATES',
    );
  }

  return trimmed;
}

export function extractYearFromDateOnly(dateOnly: string): number {
  const validated = assertValidDateOnly(dateOnly);
  return Number(validated.slice(0, 4));
}

export function dateOnlyToUtcDate(dateOnly: string): Date {
  const validated = assertValidDateOnly(dateOnly);
  return new Date(`${validated}T00:00:00.000Z`);
}

export function utcDateToDateOnly(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayInBusinessTimezone(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
