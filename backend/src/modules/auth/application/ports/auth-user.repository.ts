export const AUTH_USER_REPOSITORY = Symbol('AUTH_USER_REPOSITORY');

export interface AuthUserRecord {
  id: string;
  email: string;
  passwordHash: string;
}

//Define la búsqueda de usuario que necesita el caso de uso de inicio de sesión
export interface AuthUserRepository {
  findByEmail(email: string): Promise<AuthUserRecord | null>;
}
