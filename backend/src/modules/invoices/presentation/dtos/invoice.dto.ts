import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Invoice } from '../../domain/entities/invoice.entity';
import { InvoiceStatus } from '../../domain/enums/invoice-status.enum';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const QUANTITY_REGEX = /^\d+(?:\.\d{1,3})?$/;
const PRICE_REGEX = /^\d+(?:\.\d{1,2})?$/;
const TAX_RATE_REGEX = /^(?:0|7|10|15)(?:\.0{1,2})?$/;

export class InvoiceLineInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ example: '1.500', description: 'Cantidad positiva con máximo 3 decimales' })
  @IsString()
  @Matches(QUANTITY_REGEX, {
    message: 'quantity debe ser un decimal positivo con máximo 3 decimales.',
  })
  quantity!: string;

  @ApiPropertyOptional({
    example: '25.00',
    description: 'Override opcional del precio unitario para el borrador',
  })
  @IsOptional()
  @IsString()
  @Matches(PRICE_REGEX, {
    message: 'unitPrice debe ser un decimal no negativo con máximo 2 decimales.',
  })
  unitPrice?: string;

  @ApiPropertyOptional({
    example: '7.00',
    description: 'Override opcional de tasa ITBMS (0, 7, 10 o 15)',
  })
  @IsOptional()
  @IsString()
  @Matches(TAX_RATE_REGEX, {
    message: 'taxRate debe ser 0, 7, 10 o 15 (opcionalmente con .00).',
  })
  taxRate?: string;
}

export class CreateInvoiceDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  customerId!: string;

  @ApiProperty({ example: '2026-12-26', description: 'Fecha comercial (YYYY-MM-DD)' })
  @IsString()
  @Matches(DATE_ONLY_REGEX, { message: 'issueDate debe tener formato YYYY-MM-DD.' })
  issueDate!: string;

  @ApiProperty({ example: '2027-01-25', description: 'Fecha de vencimiento (YYYY-MM-DD)' })
  @IsString()
  @Matches(DATE_ONLY_REGEX, { message: 'dueDate debe tener formato YYYY-MM-DD.' })
  dueDate!: string;

  @ApiProperty({ type: [InvoiceLineInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => InvoiceLineInputDto)
  lines!: InvoiceLineInputDto[];
}

export class UpdateDraftInvoiceDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ example: '2026-12-26' })
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_REGEX, { message: 'issueDate debe tener formato YYYY-MM-DD.' })
  issueDate?: string;

  @ApiPropertyOptional({ example: '2027-01-25' })
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_REGEX, { message: 'dueDate debe tener formato YYYY-MM-DD.' })
  dueDate?: string;

  @ApiPropertyOptional({ type: [InvoiceLineInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => InvoiceLineInputDto)
  lines?: InvoiceLineInputDto[];
}

export class CancelInvoiceDto {
  @ApiPropertyOptional({
    example: 'Error en los datos de facturación solicitados por el cliente.',
    maxLength: 300,
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class ListInvoicesQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 10;

  @ApiPropertyOptional({ enum: InvoiceStatus })
  @IsOptional()
  @IsEnum(InvoiceStatus)
  status?: InvoiceStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  customerId?: string;
}

export class InvoiceLineResponseDto {
  @ApiPropertyOptional()
  id?: string;

  @ApiProperty()
  productId!: string;

  @ApiProperty()
  productCodeSnapshot!: string;

  @ApiProperty()
  productNameSnapshot!: string;

  @ApiPropertyOptional({ nullable: true })
  descriptionSnapshot!: string | null;

  @ApiProperty({ example: '2.500' })
  quantity!: string;

  @ApiProperty({ example: '85.00' })
  unitPrice!: string;

  @ApiProperty({ example: '7.00' })
  taxRate!: string;

  @ApiProperty({ example: '212.50' })
  lineSubtotal!: string;

  @ApiProperty({ example: '14.88' })
  lineTax!: string;

  @ApiProperty({ example: '227.38' })
  lineTotal!: string;
}

export class InvoiceResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  customerId!: string;

  @ApiPropertyOptional({ nullable: true, example: 'INV-2026-000001' })
  number!: string | null;

  @ApiProperty({ enum: InvoiceStatus })
  status!: InvoiceStatus;

  @ApiProperty({ example: '2026-12-26' })
  issueDate!: string;

  @ApiProperty({ example: '2027-01-25' })
  dueDate!: string;

  @ApiProperty()
  customerNameSnapshot!: string;

  @ApiProperty()
  customerTaxIdSnapshot!: string;

  @ApiProperty()
  customerAddressSnapshot!: string;

  @ApiProperty({ example: 'USD' })
  currency!: string;

  @ApiProperty({ example: '462.50' })
  subtotal!: string;

  @ApiProperty({ example: '14.88' })
  taxTotal!: string;

  @ApiProperty({ example: '477.38' })
  total!: string;

  @ApiPropertyOptional({ nullable: true })
  issuedAt!: string | null;

  @ApiPropertyOptional({ nullable: true })
  paidAt!: string | null;

  @ApiPropertyOptional({ nullable: true })
  cancelledAt!: string | null;

  @ApiPropertyOptional({ nullable: true })
  cancellationReason!: string | null;

  @ApiProperty({ type: [InvoiceLineResponseDto] })
  lines!: InvoiceLineResponseDto[];

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;

  static fromDomain(invoice: Invoice): InvoiceResponseDto {
    const data = invoice.toSnapshot();
    return {
      id: data.id,
      customerId: data.customerId,
      number: data.number,
      status: data.status,
      issueDate: data.issueDate,
      dueDate: data.dueDate,
      customerNameSnapshot: data.customerNameSnapshot,
      customerTaxIdSnapshot: data.customerTaxIdSnapshot,
      customerAddressSnapshot: data.customerAddressSnapshot,
      currency: 'USD',
      subtotal: data.subtotal,
      taxTotal: data.taxTotal,
      total: data.total,
      issuedAt: data.issuedAt ? data.issuedAt.toISOString() : null,
      paidAt: data.paidAt ? data.paidAt.toISOString() : null,
      cancelledAt: data.cancelledAt ? data.cancelledAt.toISOString() : null,
      cancellationReason: data.cancellationReason,
      lines: data.lines,
      createdAt: data.createdAt.toISOString(),
      updatedAt: data.updatedAt.toISOString(),
    };
  }
}

export class PaginatedInvoicesResponseDto {
  @ApiProperty({ type: [InvoiceResponseDto] })
  items!: InvoiceResponseDto[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;

  @ApiProperty()
  totalItems!: number;

  @ApiProperty()
  totalPages!: number;
}
