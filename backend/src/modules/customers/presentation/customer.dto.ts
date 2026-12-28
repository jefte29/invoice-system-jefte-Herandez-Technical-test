import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Customer } from '../domain/customer.entity';

export class CreateCustomerDto {
  @ApiProperty({ example: 'Davey Resource Group Panamá S.A.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name!: string;

  @ApiProperty({ example: '155700123-2-2026' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  taxId!: string;

  @ApiProperty({ example: 'facturacion@drgpanama.example' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: 'Ciudad del Saber, Edificio 230, Ancón, Panamá' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  address!: string;

  @ApiProperty({ example: '+507 300-1000' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  phone!: string;
}

export class UpdateCustomerDto extends PartialType(CreateCustomerDto) {}

export class CustomerResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  taxId!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  address!: string;

  @ApiProperty()
  phone!: string;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;

  static fromDomain(customer: Customer): CustomerResponseDto {
    const data = customer.toSnapshot();
    return {
      id: data.id,
      name: data.name,
      taxId: data.taxId,
      email: data.email,
      address: data.address,
      phone: data.phone,
      createdAt: data.createdAt.toISOString(),
      updatedAt: data.updatedAt.toISOString(),
    };
  }
}

/** Respuesta de actualización que conserva el cliente y agrega el mensaje de éxito. */
export class CustomerUpdateResponseDto extends CustomerResponseDto {
  @ApiProperty({ example: 'Se ha modificado el dato correctamente.' })
  message!: string;
}

/** Respuesta del DELETE exitoso de un cliente. */
export class CustomerDeleteResponseDto {
  @ApiProperty({ example: 'El cliente se ha eliminado correctamente.' })
  message!: string;
}
