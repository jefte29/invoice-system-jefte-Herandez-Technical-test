import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength } from 'class-validator';

/** Validates the credentials accepted by the login endpoint. */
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
