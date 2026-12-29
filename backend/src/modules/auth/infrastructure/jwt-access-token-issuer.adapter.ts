import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type {
  AccessTokenIssuer,
  AuthenticatedPrincipal,
} from '../application/ports/access-token-issuer.port';

/** Signs access tokens using the configured HS256 JWT module. */
@Injectable()
export class JwtAccessTokenIssuerAdapter implements AccessTokenIssuer {
  constructor(private readonly jwt: JwtService) {}

  /** Issues a token containing only the user's stable ID and normalized email. */
  issue(principal: AuthenticatedPrincipal): Promise<string> {
    return this.jwt.signAsync(principal, {
      algorithm: 'HS256',
      issuer: 'invoicer-api',
      audience: 'invoicer-spa',
    });
  }
}
