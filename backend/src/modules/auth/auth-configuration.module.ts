import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthConfiguration } from './infrastructure/auth-configuration';

/** Comparte la configuración validada de autenticación con sus adaptadores y guards. */
@Module({
  imports: [ConfigModule],
  providers: [AuthConfiguration],
  exports: [AuthConfiguration],
})
export class AuthConfigurationModule {}
