import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type {
  AccessTokenIssuer,
  AuthenticatedPrincipal,
} from '../application/ports/access-token-issuer.port';

// Firma los tokens de acceso mediante el módulo JWT configurado con HS256
@Injectable()
export class JwtAccessTokenIssuerAdapter implements AccessTokenIssuer {
  constructor(private readonly jwt: JwtService) {}

  /** Emite un token que contiene únicamente el ID estable y el correo normalizado del usuario. */
  issue(principal: AuthenticatedPrincipal): Promise<string> {
    return this.jwt.signAsync(principal, {
      algorithm: 'HS256',
      issuer: 'invoicer-api',
      audience: 'invoicer-spa',
    });
  }
}
