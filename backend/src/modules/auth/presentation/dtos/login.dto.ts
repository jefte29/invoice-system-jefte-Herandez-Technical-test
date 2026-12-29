import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength } from 'class-validator';

/** Valida las credenciales que acepta el endpoint de inicio de sesión. */
export class LoginDto {
  @ApiProperty({ example: 'admin@example.test' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: 'Use-a-long-secret-password' })
  @IsString()
  @MaxLength(128)
  password!: string;
}
