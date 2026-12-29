import { ConfigService } from '@nestjs/config';
import { AuthConfiguration } from './auth-configuration';

describe('AuthConfiguration', () => {
  const validConfig = {
    JWT_SECRET: 'test-secret-with-more-than-thirty-two-bytes-jefte',
    JWT_ACCESS_TTL_SECONDS: '900',
    AUTH_COOKIE_NAME: 'invoicer_session',
    AUTH_COOKIE_SECURE: 'false',
    AUTH_COOKIE_SAME_SITE: 'lax',
    WEB_ORIGIN: 'http://localhost:5173',
    NODE_ENV: 'test',
  };

  it('creates an HttpOnly cookie with the configured access-token lifetime', () => {
    const config = new AuthConfiguration(new ConfigService(validConfig));

    expect(config.accessTokenTtlSeconds).toBe(900);
    expect(config.cookieOptions).toMatchObject({
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/api',
      maxAge: 900_000,
    });
    expect(config.allowedOrigins.has('http://localhost:5173')).toBe(true);
  });

  it('rejects short secrets and unsafe production cookie settings', () => {
    expect(
      () =>
        new AuthConfiguration(
          new ConfigService({ ...validConfig, JWT_SECRET: 'short' }),
        ),
    ).toThrow('JWT_SECRET');

    expect(
      () =>
        new AuthConfiguration(
          new ConfigService({
            ...validConfig,
            NODE_ENV: 'production',
            AUTH_COOKIE_SECURE: 'false',
          }),
        ),
    ).toThrow('AUTH_COOKIE_SECURE');
  });
});
