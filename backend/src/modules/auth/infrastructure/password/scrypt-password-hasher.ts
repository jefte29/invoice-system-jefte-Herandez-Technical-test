import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import type { PasswordHasher } from '../../application/ports/password-hasher.port';

const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const STORED_HASH_PATTERN = /^scrypt\$16384\$8\$1\$([a-f0-9]{32})\$([a-f0-9]{128})$/;

/** Cifra y verifica las contraseñas con una función de derivación de clave (KDF) con sal, deliberadamente costosa. */
@Injectable()
export class ScryptPasswordHasher implements PasswordHasher {
  /** Genera un valor aleatorio único («salt») de modo que contraseñas iguales no compartan los hashes almacenados. */
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const derivedKey = await this.derive(password, salt);
    return `scrypt$16384$8$1$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
  }

  /** Verifica una contraseña mediante la comparación de claves derivadas en tiempo constante. */
  async verify(password: string, storedHash: string): Promise<boolean> {
    const match = STORED_HASH_PATTERN.exec(storedHash);
    if (!match) {
      return false;
    }

    const salt = Buffer.from(match[1], 'hex');
    const expectedKey = Buffer.from(match[2], 'hex');
    const actualKey = await this.derive(password, salt);
    return timingSafeEqual(actualKey, expectedKey);
  }

  /** Deriva una clave scrypt de longitud fija usando los parámetros establecidos por la aplicación. */
  private derive(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scryptCallback(password, salt, KEY_LENGTH, SCRYPT_OPTIONS, (error, key) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(key);
      });
    });
  }
}
