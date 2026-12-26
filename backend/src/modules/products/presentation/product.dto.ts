import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { Product } from '../domain/product.entity';

const DECIMAL_PRICE_REGEX = /^\d+(?:\.\d{1,2})?$/;
const DECIMAL_RATE_REGEX = /^(?:0|7|10|15)(?:\.0{1,2})?$/;

export class CreateProductDto {
  @ApiProperty({ example: 'SRV-CONS-01' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  code!: string;

  @ApiProperty({ example: 'Consultoría Técnica Forestal' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name!: string;

  @ApiPropertyOptional({ example: 'Evaluación e inventario arbóreo por hora técnica' })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiProperty({ example: '85.00', description: 'Precio unitario en USD (máximo 2 decimales)' })
  @IsString()
  @Matches(DECIMAL_PRICE_REGEX, {
    message: 'unitPrice debe ser un decimal no negativo con máximo 2 decimales.',
  })
  unitPrice!: string;

  @ApiProperty({
    example: '7.00',
    description: 'Tasa ITBMS permitida para el MVP: 0, 7, 10 o 15',
  })
  @IsString()
  @Matches(DECIMAL_RATE_REGEX, {
    message: 'taxRate debe ser 0, 7, 10 o 15 (opcionalmente con .00).',
  })
  taxRate!: string;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}

export class ProductResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  code!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ nullable: true })
  description!: string | null;

  @ApiProperty({ example: '85.00' })
  unitPrice!: string;

  @ApiProperty({ example: '7.00' })
  taxRate!: string;

  @ApiProperty({ example: 'USD' })
  currency!: string;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;

  static fromDomain(product: Product): ProductResponseDto {
    const data = product.toSnapshot();
    return {
      id: data.id,
      code: data.code,
      name: data.name,
      description: data.description,
      unitPrice: data.unitPrice,
      taxRate: data.taxRate,
      currency: 'USD',
      createdAt: data.createdAt.toISOString(),
      updatedAt: data.updatedAt.toISOString(),
    };
  }
}
