export const ACCESS_TOKEN_ISSUER = Symbol('ACCESS_TOKEN_ISSUER');

export interface AuthenticatedPrincipal {
  sub: string;
  email: string;
}

//Define la emisión de tokens de acceso sin acoplar el caso de uso a la librería JWT
export interface AccessTokenIssuer {
  issue(principal: AuthenticatedPrincipal): Promise<string>;
}
