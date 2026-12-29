import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { InvalidRequestOriginError } from '../domain/auth.errors';
import { AuthConfiguration } from '../infrastructure/auth-configuration';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Rejects browser state changes submitted from origins outside WEB_ORIGIN. */
@Injectable()
export class RequestOriginGuard implements CanActivate {
  constructor(private readonly authConfig: AuthConfiguration) {}

  /** Allows non-browser clients without Origin and validates browser-provided origins. */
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
