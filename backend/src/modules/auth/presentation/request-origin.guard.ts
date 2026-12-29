import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { InvalidRequestOriginError } from '../domain/auth.errors';
import { AuthConfiguration } from '../infrastructure/auth-configuration';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Rechaza cambios de estado del navegador enviados desde orígenes ajenos a WEB_ORIGIN. */
@Injectable()
export class RequestOriginGuard implements CanActivate {
  constructor(private readonly authConfig: AuthConfiguration) {}

  /** Permite clientes no web sin Origin y valida el origen enviado por los navegadores. */
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(request.method.toUpperCase())) {
      return true;
    }

    const origin = request.get('origin');
    if (origin && !this.authConfig.allowedOrigins.has(origin)) {
      throw new InvalidRequestOriginError();
    }
    return true;
  }
}
