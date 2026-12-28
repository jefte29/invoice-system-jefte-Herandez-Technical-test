import { Inject, Injectable } from '@nestjs/common';
import { ValidationDomainError } from '../../../../shared/domain/errors/domain.error';
import {
  MONTHLY_REPORT_READER,
  type MonthlyReportFilter,
  type MonthlyReportReader,
  type MonthlyReportRow,
} from '../ports/monthly-report.reader';

export const MAX_REPORT_MONTHS = 24;
export const REPORT_MONTH_PATTERN = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;
export const INVALID_REPORT_MONTH_MESSAGE =
  'Indica los meses del reporte con el formato AAAA-MM.';
export const INVERTED_REPORT_PERIOD_MESSAGE =
  'El mes inicial no puede ser posterior al mes final.';
export const REPORT_PERIOD_TOO_LONG_MESSAGE = `El período máximo del reporte es de ${MAX_REPORT_MONTHS} meses.`;

function monthIndex(month: string): number {
  if (!REPORT_MONTH_PATTERN.test(month)) {
    throw new ValidationDomainError(
      INVALID_REPORT_MONTH_MESSAGE,
      'INVALID_REPORT_PERIOD',
    );
  }
  return Number(month.slice(0, 4)) * 12 + Number(month.slice(5));
}

@Injectable()
export class GetMonthlyReportUseCase {
  constructor(
    @Inject(MONTHLY_REPORT_READER)
    private readonly reader: MonthlyReportReader,
  ) {}

  async execute(filter: MonthlyReportFilter): Promise<MonthlyReportRow[]> {
    const months = monthIndex(filter.toMonth) - monthIndex(filter.fromMonth) + 1;
    if (months < 1) {
      throw new ValidationDomainError(
        INVERTED_REPORT_PERIOD_MESSAGE,
        'INVALID_REPORT_PERIOD',
      );
    }
    if (months > MAX_REPORT_MONTHS) {
      throw new ValidationDomainError(
        REPORT_PERIOD_TOO_LONG_MESSAGE,
        'INVALID_REPORT_PERIOD',
      );
    }
    return this.reader.read(filter);
  }
}
