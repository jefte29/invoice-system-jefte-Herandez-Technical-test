import { Inject, Injectable } from '@nestjs/common';
import {
  ACCESS_TOKEN_ISSUER,
  type AccessTokenIssuer,
} from '../ports/access-token-issuer.port';
import {
  AUTH_USER_REPOSITORY,
  type AuthUserRepository,
} from '../ports/auth-user.repository';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../ports/password-hasher.port';
import { InvalidCredentialsError } from '../../domain/auth.errors';

const DUMMY_PASSWORD_HASH =
  'scrypt$16384$8$1$00000000000000000000000000000000$00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000';

//Autentica al usuario y emite un token de acceso de corta duración
@Injectable()
export class AuthenticateUserUseCase {
  constructor(
    @Inject(AUTH_USER_REPOSITORY)
    private readonly users: AuthUserRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwords: PasswordHasher,
    @Inject(ACCESS_TOKEN_ISSUER)
    private readonly tokens: AccessTokenIssuer,
  ) {}

  // Usa el mismo error genérico para correos desconocidos y contraseñas incorrectas.
  async execute(email: string, password: string): Promise<{
    token: string;
    user: { id: string; email: string };
  }> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.users.findByEmail(normalizedEmail);
    const passwordMatches = await this.passwords.verify(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !passwordMatches) {
      throw new InvalidCredentialsError();
    }

    const principal = { sub: user.id, email: user.email };
    return {
      token: await this.tokens.issue(principal),
      user: { id: user.id, email: user.email },
    };
  }
}
