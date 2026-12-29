import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedPrincipal } from '../application/ports/access-token-issuer.port';

/** Reads the authenticated principal attached by the global JWT guard. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedPrincipal => {
    const request = context.switchToHttp().getRequest<{
      user: AuthenticatedPrincipal;
    }>();
    return request.user;
  },
);
