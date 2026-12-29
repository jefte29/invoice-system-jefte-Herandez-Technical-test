export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');

//Abstrae el hash de contraseñas para desacoplar la lógica de la función KDF utilizada
export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, storedHash: string): Promise<boolean>;
}
