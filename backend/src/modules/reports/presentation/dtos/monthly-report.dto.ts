import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Matches } from 'class-validator';
import {
  INVALID_REPORT_MONTH_MESSAGE,
  REPORT_MONTH_PATTERN,
} from '../../application/use-cases/get-monthly-report.use-case';

export class MonthlyReportQueryDto {
  @ApiProperty({ example: '2026-07', description: 'Primer mes incluido (AAAA-MM)' })
  @IsString({ message: INVALID_REPORT_MONTH_MESSAGE })
  @Matches(REPORT_MONTH_PATTERN, { message: INVALID_REPORT_MONTH_MESSAGE })
  fromMonth!: string;

  @ApiProperty({ example: '2026-12', description: 'Último mes incluido (AAAA-MM)' })
  @IsString({ message: INVALID_REPORT_MONTH_MESSAGE })
  @Matches(REPORT_MONTH_PATTERN, { message: INVALID_REPORT_MONTH_MESSAGE })
  toMonth!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  customerId?: string;
}

export class MonthlyReportRowDto {
  @ApiProperty({ example: '2026-12', description: 'Mes de issueDate' })
  month!: string;

  @ApiProperty({ format: 'uuid' })
  customerId!: string;

  @ApiProperty({ description: 'Nombre actual del cliente' })
  customerName!: string;

  @ApiProperty({ example: 2, description: 'Facturas EMITIDA y PAGADA' })
  invoiceCount!: number;

  @ApiProperty({ example: '321.00', description: 'EMITIDA + PAGADA (USD)' })
  invoicedTotal!: string;

  @ApiProperty({
    example: '214.00',
    description: 'PAGADA, según el mes de emisión y no el de pago (USD)',
  })
  collectedTotal!: string;

  @ApiProperty({ example: '107.00', description: 'EMITIDA (USD)' })
  pendingTotal!: string;
}
