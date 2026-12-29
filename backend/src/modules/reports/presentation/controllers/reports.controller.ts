import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { GetMonthlyReportUseCase } from '../../application/use-cases/get-monthly-report.use-case';
import { MonthlyReportQueryDto, MonthlyReportRowDto } from '../dtos/monthly-report.dto';

@ApiTags('Reports')
@ApiCookieAuth('cookieAuth')
@Controller('reports')
export class ReportsController {
  constructor(private readonly getMonthlyReport: GetMonthlyReportUseCase) {}

  /** Totales por mes de emisión y cliente. Excluye BORRADOR y ANULADA. */
  @Get('monthly')
  @ApiOperation({ summary: 'Reporte mensual por cliente (máximo 24 meses, solo lectura)' })
  @ApiResponse({ status: 200, type: [MonthlyReportRowDto] })
  @ApiResponse({ status: 400, description: 'Período o cliente inválido' })
  monthly(@Query() query: MonthlyReportQueryDto): Promise<MonthlyReportRowDto[]> {
    return this.getMonthlyReport.execute({
      fromMonth: query.fromMonth,
      toMonth: query.toMonth,
      customerId: query.customerId,
    });
  }
}
