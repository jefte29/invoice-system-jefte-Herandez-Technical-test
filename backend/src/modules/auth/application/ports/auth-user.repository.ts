export const AUTH_USER_REPOSITORY = Symbol('AUTH_USER_REPOSITORY');

export interface AuthUserRecord {
  id: string;
  email: string;
  passwordHash: string;
}

/** Defines the user lookup required by the login use case. */
export interface AuthUserRepository {
  findByEmail(email: string): Promise<AuthUserRecord | null>;
}
