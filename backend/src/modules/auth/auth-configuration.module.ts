import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthConfiguration } from './infrastructure/auth-configuration';

/** Shares validated auth settings with the authentication adapters and guards. */
@Module({
  imports: [ConfigModule],
  providers: [AuthConfiguration],
  exports: [AuthConfiguration],
})
export class AuthConfigurationModule {}
