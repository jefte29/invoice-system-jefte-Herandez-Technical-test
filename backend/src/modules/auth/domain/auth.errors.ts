import { DomainError } from '../../../shared/domain/errors/domain.error';

/** Proporciona una respuesta única que no revela si falló el correo o la contraseña. */
export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('INVALID_CREDENTIALS', 'Correo o contraseña incorrectos.', 401);
  }
}

/** Representa un token de acceso ausente o inválido sin exponer detalles de verificación. */
export class AuthenticationRequiredError extends DomainError {
  constructor() {
    super('AUTHENTICATION_REQUIRED', 'Debes iniciar sesión para acceder a este recurso.', 401);
  }
}

/** Rechaza mutaciones del navegador cuyo Origin no esté entre los orígenes configurados del frontend. */
export class InvalidRequestOriginError extends DomainError {
  constructor() {
    super('INVALID_REQUEST_ORIGIN', 'El origen de la solicitud no está permitido.', 403);
  }
}
