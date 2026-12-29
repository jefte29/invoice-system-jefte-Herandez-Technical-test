export const ACCESS_TOKEN_ISSUER = Symbol('ACCESS_TOKEN_ISSUER');

export interface AuthenticatedPrincipal {
  sub: string;
  email: string;
}

/** Defines access-token issuance without exposing the JWT library to the use case. */
export interface AccessTokenIssuer {
  issue(principal: AuthenticatedPrincipal): Promise<string>;
}
