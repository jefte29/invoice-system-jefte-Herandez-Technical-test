import { ConfigModule } from '@nestjs/config';
import { Controller, Get, Module } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { resolve } from 'node:path';
import request from 'supertest';
import { AuthModule } from '../auth.module';
import { AuthConfiguration } from '../infrastructure/auth-configuration';
import { AUTH_USER_REPOSITORY } from '../application/ports/auth-user.repository';
import { PASSWORD_HASHER } from '../application/ports/password-hasher.port';
import type { AuthUserRepository } from '../application/ports/auth-user.repository';
import type { PasswordHasher } from '../application/ports/password-hasher.port';
import type { AuthenticatedPrincipal } from '../application/ports/access-token-issuer.port';
import { PrismaModule } from '../../../shared/infrastructure/prisma/prisma.module';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../../shared/presentation/filters/domain-exception.filter';
import { CurrentUser } from './current-user.decorator';
import { Public } from './public.decorator';

@Controller('test-private')
class PrivateTestController {
  /** Expone las declaraciones verificadas únicamente para probar el guard global de autenticación. */
  @Get()
  currentUser(@CurrentUser() user: AuthenticatedPrincipal): AuthenticatedPrincipal {
    return user;
  }
}

@Controller('test-public')
class PublicTestController {
  /** Confirma que las rutas marcadas como públicas omiten el guard de autenticación. */
  @Public()
  @Get()
  check(): { status: string } {
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    // La configuración sale del .env (raíz o backend) o del entorno; aquí no se define ningún valor
    ConfigModule.forRoot({
      isGlobal: true,
      // Mismo orden que la aplicación: primero el de la raíz
      envFilePath: [
        resolve(__dirname, '../../../../../.env'),
        resolve(__dirname, '../../../../.env'),
      ],
    }),
    PrismaModule,
    AuthModule,
  ],
  controllers: [PrivateTestController, PublicTestController],
})
class AuthHttpTestModule {}

describe('Authentication HTTP boundary', () => {
  let app: INestApplication;
  let users: jest.Mocked<AuthUserRepository>;
  let passwords: jest.Mocked<PasswordHasher>;
  let config: AuthConfiguration;
  /** Primer origen permitido según WEB_ORIGINS. */
  let webOrigin: string;

  beforeAll(async () => {
    users = {
      findByEmail: jest.fn().mockImplementation(async (email: string) =>
        email === 'admin@example.test'
          ? {
              id: 'auth-user-id',
              email,
              passwordHash: 'stored-hash',
            }
          : null,
      ),
    };
    passwords = {
      hash: jest.fn(),
      verify: jest.fn().mockImplementation(async (_password, hash) =>
        hash === 'stored-hash',
      ),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AuthHttpTestModule],
    })
      .overrideProvider(AUTH_USER_REPOSITORY)
      .useValue(users)
      .overrideProvider(PASSWORD_HASHER)
      .useValue(passwords)
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.use((_request: Request, response: Response, next: NextFunction) => {
      response.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, private',
      );
      next();
    });
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();
    config = app.get(AuthConfiguration);
    [webOrigin] = config.allowedOrigins;
  });

  afterAll(async () => {
    await app.close();
  });

  it('allows public routes and rejects business routes without a cookie', async () => {
    await request(app.getHttpServer())
      .get('/api/test-public')
      .expect(200)
      .expect({ status: 'ok' });

    const protectedResponse = await request(app.getHttpServer())
      .get('/api/test-private')
      .expect(401);
    expect(protectedResponse.body.code).toBe('AUTHENTICATION_REQUIRED');
    expect(protectedResponse.headers['cache-control']).toContain('no-store');
  });

  it('sets an HttpOnly cookie and uses it to authorize subsequent requests', async () => {
    const agent = request.agent(app.getHttpServer());
    const login = await agent
      .post('/api/auth/login')
      .set('Origin', webOrigin)
      .send({
        email: 'ADMIN@example.test',
        password: 'valid-test-password',
      })
      .expect(200);
    const setCookieHeader = login.headers['set-cookie'];
    const cookie = (Array.isArray(setCookieHeader)
      ? setCookieHeader
      : [setCookieHeader ?? '']
    )
      .join(';')
      .toLowerCase();

    expect(cookie).toContain('httponly');
    expect(cookie).toContain(`samesite=${String(config.cookieOptions.sameSite)}`);
    expect(cookie).toContain('path=/api');
    expect(login.body.user.email).toBe('admin@example.test');
    expect(login.body).not.toHaveProperty('token');

    await agent
      .get('/api/test-private')
      .expect(200)
      .expect({ sub: 'auth-user-id', email: 'admin@example.test' });
    await agent
      .get('/api/auth/me')
      .expect(200)
      .expect({ id: 'auth-user-id', email: 'admin@example.test' });
  });

  it('rejects invalid credentials and disallowed browser origins', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'unknown@example.test', password: 'invalid-password' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('Origin', 'https://attacker.example')
      .send({ email: 'admin@example.test', password: 'valid-test-password' })
      .expect(403);
  });

  it('clears the cookie on logout and rejects the next protected request', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/login')
      .send({ email: 'admin@example.test', password: 'valid-test-password' })
      .expect(200);
    const logout = await agent.post('/api/auth/logout').expect(200);

    expect(logout.headers['set-cookie'][0]).toContain('Expires=');
    await agent.get('/api/test-private').expect(401);
  });
});
