import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ACCESS_TOKEN_ISSUER } from './application/ports/access-token-issuer.port';
import { AUTH_USER_REPOSITORY } from './application/ports/auth-user.repository';
import { PASSWORD_HASHER } from './application/ports/password-hasher.port';
import { AuthenticateUserUseCase } from './application/use-cases/authenticate-user.use-case';
import { AuthConfiguration } from './infrastructure/auth-configuration';
import { JwtAccessTokenIssuerAdapter } from './infrastructure/jwt-access-token-issuer.adapter';
import { PrismaAuthUserRepository } from './infrastructure/prisma-auth-user.repository';
import { ScryptPasswordHasher } from './infrastructure/password/scrypt-password-hasher';
import { AuthConfigurationModule } from './auth-configuration.module';
import { AuthController } from './presentation/auth.controller';
import { JwtAuthGuard } from './presentation/jwt-auth.guard';
import { RequestOriginGuard } from './presentation/request-origin.guard';

@Module({
  imports: [
    AuthConfigurationModule,
    JwtModule.registerAsync({
      imports: [AuthConfigurationModule],
      inject: [AuthConfiguration],
      useFactory: (authConfig: AuthConfiguration) => ({
        secret: authConfig.jwtSecret,
        signOptions: {
          algorithm: 'HS256' as const,
          expiresIn: authConfig.accessTokenTtlSeconds,
          issuer: 'invoicer-api',
          audience: 'invoicer-spa',
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    { provide: AUTH_USER_REPOSITORY, useClass: PrismaAuthUserRepository },
    { provide: PASSWORD_HASHER, useClass: ScryptPasswordHasher },
    { provide: ACCESS_TOKEN_ISSUER, useClass: JwtAccessTokenIssuerAdapter },
    AuthenticateUserUseCase,
    JwtAuthGuard,
    RequestOriginGuard,
    { provide: APP_GUARD, useClass: RequestOriginGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AuthModule {}
