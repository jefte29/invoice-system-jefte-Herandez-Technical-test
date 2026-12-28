import type {
  MonthlyReportFilter,
  MonthlyReportReader,
} from '../ports/monthly-report.reader';
import { GetMonthlyReportUseCase } from './get-monthly-report.use-case';

function setup() {
  const calls: MonthlyReportFilter[] = [];
  const reader: MonthlyReportReader = {
    read: async (filter) => {
      calls.push(filter);
      return [];
    },
  };
  return { calls, useCase: new GetMonthlyReportUseCase(reader) };
}

describe('GetMonthlyReportUseCase', () => {
  it('accepts a single month and passes the customer filter to the reader', async () => {
    const { calls, useCase } = setup();
    const filter = { fromMonth: '2026-12', toMonth: '2026-12', customerId: 'c1' };

    await expect(useCase.execute(filter)).resolves.toEqual([]);
    expect(calls).toEqual([filter]);
  });

  it('accepts exactly 24 months across years', async () => {
    const { useCase } = setup();
    await expect(
      useCase.execute({ fromMonth: '2025-01', toMonth: '2026-12' }),
    ).resolves.toEqual([]);
  });

  it.each([
    ['2025-01', '2027-01', 'El período máximo del reporte es de 24 meses.'],
    ['2026-12', '2026-11', 'El mes inicial no puede ser posterior al mes final.'],
    ['2026-13', '2026-12', 'Indica los meses del reporte con el formato AAAA-MM.'],
    ['2026-1', '2026-12', 'Indica los meses del reporte con el formato AAAA-MM.'],
  ])('rejects the period %s..%s without reading', async (fromMonth, toMonth, message) => {
    const { calls, useCase } = setup();

    await expect(useCase.execute({ fromMonth, toMonth })).rejects.toThrow(message);
    expect(calls).toEqual([]);
  });
});
