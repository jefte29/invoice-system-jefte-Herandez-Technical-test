import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedPrincipal } from '../application/ports/access-token-issuer.port';

/** Obtiene el usuario autenticado que adjunta el guard global de JWT. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedPrincipal => {
    const request = context.switchToHttp().getRequest<{
      user: AuthenticatedPrincipal;
    }>();
    return request.user;
  },
);
