import { INestApplication } from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import request from 'supertest';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';
import { ScryptPasswordHasher } from '../../src/modules/auth/infrastructure/password/scrypt-password-hasher';

const passwordHasher = new ScryptPasswordHasher();

/** Provides isolated credentials and a cookie-preserving agent for protected e2e flows. */
export async function createAuthenticatedTestClient(
  app: INestApplication,
  prisma: PrismaService,
): Promise<{
  agent: ReturnType<typeof request.agent>;
  cleanup: () => Promise<void>;
}> {
  const email = `e2e-${randomUUID()}@example.test`;
  const password = randomBytes(24).toString('hex');
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await passwordHasher.hash(password),
    },
  });
  const agent = request.agent(app.getHttpServer());

  await agent.post('/api/auth/login').send({ email, password }).expect(200);
  return {
    agent,
    cleanup: async () => {
      await prisma.user.delete({ where: { id: user.id } });
    },
  };
}

/** Sets non-secret, short-lived JWT settings before the e2e Nest application boots. */
export function configureE2eAuthEnvironment(): void {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.JWT_ACCESS_TTL_SECONDS = '900';
  process.env.AUTH_COOKIE_NAME = 'invoicer_session';
  process.env.AUTH_COOKIE_SECURE = 'false';
  process.env.AUTH_COOKIE_SAME_SITE = 'lax';
  process.env.WEB_ORIGIN = 'http://localhost:5173';
}
