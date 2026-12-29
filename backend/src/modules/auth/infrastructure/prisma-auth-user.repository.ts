import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import type {
  AuthUserRecord,
  AuthUserRepository,
} from '../application/ports/auth-user.repository';

// Lee únicamente las credenciales que necesita el caso de uso de autenticación.
@Injectable()
export class PrismaAuthUserRepository implements AuthUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Busca el correo normalizado y omite los campos exclusivos de persistencia
  findByEmail(email: string): Promise<AuthUserRecord | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, passwordHash: true },
    });
  }
}
