export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');

/** Abstracts password hashing so application logic is independent of the KDF. */
export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, storedHash: string): Promise<boolean>;
}
