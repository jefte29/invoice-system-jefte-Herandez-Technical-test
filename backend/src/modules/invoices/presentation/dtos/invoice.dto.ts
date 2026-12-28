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
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Invoice } from '../../domain/entities/invoice.entity';
import { InvoiceStatus } from '../../domain/enums/invoice-status.enum';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const QUANTITY_REGEX = /^(?=.*[1-9])\d+(?:\.\d{1,3})?$/;
const PRICE_REGEX = /^\d+(?:\.\d{1,2})?$/;
const TAX_RATE_REGEX = /^(?:0|7|10|15)(?:\.0{1,2})?$/;
const INVALID_INVOICE_DATES_MESSAGE =
  'Verifica las fechas de emisión y vencimiento de la factura.';
const INVALID_INVOICE_LINES_MESSAGE =
  'Agrega al menos un producto o servicio antes de guardar la factura.';
const INVALID_INVOICE_QUANTITY_MESSAGE =
  'La cantidad debe ser mayor que cero y tener como máximo tres decimales.';
const REQUIRED_CANCELLATION_REASON_MESSAGE =
  'Indica el motivo de anulación de la factura.';

export class InvoiceLineInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ example: '1.500', description: 'Cantidad positiva con máximo 3 decimales' })
  @IsString({ message: INVALID_INVOICE_QUANTITY_MESSAGE })
  @Matches(QUANTITY_REGEX, {
    message: INVALID_INVOICE_QUANTITY_MESSAGE,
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
  @IsString({ message: INVALID_INVOICE_DATES_MESSAGE })
  @Matches(DATE_ONLY_REGEX, { message: INVALID_INVOICE_DATES_MESSAGE })
  issueDate!: string;

  @ApiProperty({ example: '2027-01-25', description: 'Fecha de vencimiento (YYYY-MM-DD)' })
  @IsString({ message: INVALID_INVOICE_DATES_MESSAGE })
  @Matches(DATE_ONLY_REGEX, { message: INVALID_INVOICE_DATES_MESSAGE })
  dueDate!: string;

  @ApiProperty({ type: [InvoiceLineInputDto] })
  @IsArray()
  @ArrayMinSize(1, { message: INVALID_INVOICE_LINES_MESSAGE })
  @ValidateNested({ each: true })
  @Type(() => InvoiceLineInputDto)
  lines!: InvoiceLineInputDto[];
}

export class UpdateDraftInvoiceDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ example: '2026-12-26' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: INVALID_INVOICE_DATES_MESSAGE })
  @Matches(DATE_ONLY_REGEX, { message: INVALID_INVOICE_DATES_MESSAGE })
  issueDate?: string;

  @ApiPropertyOptional({ example: '2027-01-25' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: INVALID_INVOICE_DATES_MESSAGE })
  @Matches(DATE_ONLY_REGEX, { message: INVALID_INVOICE_DATES_MESSAGE })
  dueDate?: string;

  @ApiPropertyOptional({ type: [InvoiceLineInputDto] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(1, { message: INVALID_INVOICE_LINES_MESSAGE })
  @ValidateNested({ each: true })
  @Type(() => InvoiceLineInputDto)
  lines?: InvoiceLineInputDto[];
}

export class CancelInvoiceDto {
  @ApiProperty({
    example: 'Error en los datos de facturación solicitados por el cliente.',
    description: 'Motivo obligatorio de anulación.',
    maxLength: 300,
  })
  @IsString({ message: REQUIRED_CANCELLATION_REASON_MESSAGE })
  @Matches(/\S/, { message: REQUIRED_CANCELLATION_REASON_MESSAGE })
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

/** Respuesta de una operación que modifica el estado o los datos de una factura. */
export class InvoiceActionResponseDto extends InvoiceResponseDto {
  @ApiProperty({ example: 'La factura se ha guardado como borrador correctamente.' })
  message!: string;

  /** Conserva el DTO de factura e incorpora el mensaje de resultado de la operación. */
  static withMessage(
    invoice: Invoice,
    message: string,
  ): InvoiceActionResponseDto {
    return Object.assign(
      new InvoiceActionResponseDto(),
      InvoiceResponseDto.fromDomain(invoice),
      { message },
    );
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
