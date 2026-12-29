import { DomainError } from '../../../shared/domain/errors/domain.error';

/** Provides one non-enumerating response for invalid email/password pairs. */
export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('INVALID_CREDENTIALS', 'Correo o contraseña incorrectos.', 401);
  }
}

/** Represents a missing or invalid access token without exposing verification details. */
export class AuthenticationRequiredError extends DomainError {
  constructor() {
    super('AUTHENTICATION_REQUIRED', 'Debes iniciar sesión para acceder a este recurso.', 401);
  }
}

/** Rejects browser mutations whose Origin is outside the configured frontend origins. */
export class InvalidRequestOriginError extends DomainError {
  constructor() {
    super('INVALID_REQUEST_ORIGIN', 'El origen de la solicitud no está permitido.', 403);
  }
}
