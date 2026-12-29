import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import type {
  AuthUserRecord,
  AuthUserRepository,
} from '../application/ports/auth-user.repository';

/** Reads only the credentials needed by the authentication use case. */
@Injectable()
export class PrismaAuthUserRepository implements AuthUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Finds a normalized email without returning persistence-only fields. */
  findByEmail(email: string): Promise<AuthUserRecord | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, passwordHash: true },
    });
  }
}
