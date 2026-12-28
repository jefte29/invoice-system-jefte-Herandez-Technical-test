import { Module } from '@nestjs/common';
import { MONTHLY_REPORT_READER } from './application/ports/monthly-report.reader';
import { GetMonthlyReportUseCase } from './application/use-cases/get-monthly-report.use-case';
import { PrismaMonthlyReportReader } from './infrastructure/persistence/prisma/prisma-monthly-report.reader';
import { ReportsController } from './presentation/controllers/reports.controller';

@Module({
  controllers: [ReportsController],
  providers: [
    { provide: MONTHLY_REPORT_READER, useClass: PrismaMonthlyReportReader },
    GetMonthlyReportUseCase,
  ],
})
export class ReportsModule {}
