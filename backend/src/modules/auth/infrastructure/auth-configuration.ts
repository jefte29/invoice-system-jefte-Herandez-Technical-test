import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions } from 'express';

// Valida la configuración de autenticación y expone opciones seguras para cookies y tokens
@Injectable()
export class AuthConfiguration {
  readonly jwtSecret: string;
  readonly accessTokenTtlSeconds: number;
  readonly cookieName: string;
  readonly cookieOptions: CookieOptions;
  readonly allowedOrigins: ReadonlySet<string>;

  constructor(config: ConfigService) {
    const secret = config.get<string>('JWT_SECRET')?.trim();
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
      throw new Error('JWT_SECRET debe tener al menos 32 bytes y configurarse en .env.');
    }
    this.jwtSecret = secret;

    const ttl = Number(config.get<string>('JWT_ACCESS_TTL_SECONDS') ?? '900');
    if (!Number.isSafeInteger(ttl) || ttl < 60 || ttl > 86_400) {
      throw new Error('JWT_ACCESS_TTL_SECONDS debe ser un entero entre 60 y 86400.');
    }
    this.accessTokenTtlSeconds = ttl;

    this.cookieName = config.get<string>('AUTH_COOKIE_NAME')?.trim() || 'invoicer_session';
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(this.cookieName)) {
      throw new Error('AUTH_COOKIE_NAME solo puede contener letras, números, guion y guion bajo.');
    }
    const secureValue = config.get<string>('AUTH_COOKIE_SECURE')?.toLowerCase() ?? 'false';
    if (secureValue !== 'true' && secureValue !== 'false') {
      throw new Error('AUTH_COOKIE_SECURE debe ser true o false.');
    }
    const secure = secureValue === 'true';
    if (config.get<string>('NODE_ENV') === 'production' && !secure) {
      throw new Error('AUTH_COOKIE_SECURE debe ser true en producción con HTTPS.');
    }

    const sameSite = config.get<string>('AUTH_COOKIE_SAME_SITE')?.toLowerCase() ?? 'lax';
    if (sameSite !== 'lax' && sameSite !== 'strict') {
      throw new Error('AUTH_COOKIE_SAME_SITE debe ser lax o strict.');
    }

    const origins = (config.get<string>('WEB_ORIGIN') ?? 'http://localhost:5173')
      .split(',')
      .map((origin) => new URL(origin.trim()).origin);
    this.allowedOrigins = new Set(origins);
    this.cookieOptions = {
      httpOnly: true,
      secure,
      sameSite,
      path: '/api',
      maxAge: ttl * 1000,
    };
  }
}
