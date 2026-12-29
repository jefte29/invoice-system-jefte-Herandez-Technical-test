import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { AuthenticatedPrincipal } from '../application/ports/access-token-issuer.port';
import { AuthenticationRequiredError } from '../domain/auth.errors';
import { AuthConfiguration } from '../infrastructure/auth-configuration';
import { IS_PUBLIC_ROUTE } from './public.decorator';

type AuthenticatedRequest = Request & { user?: AuthenticatedPrincipal };

/** Protects all routes by default and attaches claims from a valid cookie JWT. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly authConfig: AuthConfiguration,
  ) {}

  /** Skips explicitly public routes and rejects absent, invalid, or expired tokens. */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.cookies?.[this.authConfig.cookieName];
    if (typeof token !== 'string' || token.length === 0) {
      throw new AuthenticationRequiredError();
    }

    let payload: AuthenticatedPrincipal;
    try {
      payload = await this.jwt.verifyAsync<AuthenticatedPrincipal>(token, {
        secret: this.authConfig.jwtSecret,
        algorithms: ['HS256'],
        issuer: 'invoicer-api',
        audience: 'invoicer-spa',
      });
    } catch {
      throw new AuthenticationRequiredError();
    }

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string'
    ) {
      throw new AuthenticationRequiredError();
    }
    request.user = { sub: payload.sub, email: payload.email };
    return true;
  }
}
