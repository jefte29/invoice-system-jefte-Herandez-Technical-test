import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { AuthenticatedPrincipal } from '../application/ports/access-token-issuer.port';
import { AuthenticateUserUseCase } from '../application/use-cases/authenticate-user.use-case';
import { AuthConfiguration } from '../infrastructure/auth-configuration';
import { CurrentUser } from './current-user.decorator';
import { LoginDto } from './dtos/login.dto';
import { Public } from './public.decorator';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authenticateUser: AuthenticateUserUseCase,
    private readonly authConfig: AuthConfiguration,
  ) {}

  /** Validates credentials and stores the short-lived JWT in an HttpOnly cookie. */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión y establecer cookie de acceso' })
  @ApiResponse({ status: 200, description: 'Sesión iniciada' })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ message: string; user: { id: string; email: string } }> {
    const result = await this.authenticateUser.execute(dto.email, dto.password);
    response.cookie(
      this.authConfig.cookieName,
      result.token,
      this.authConfig.cookieOptions,
    );
    return {
      message: 'Inicio de sesión exitoso.',
      user: result.user,
    };
  }

  /** Clears the browser cookie; an already copied token remains valid until expiry. */
  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cerrar sesión y eliminar la cookie del navegador' })
  @ApiResponse({ status: 200, description: 'Sesión cerrada' })
  logout(@Res({ passthrough: true }) response: Response): { message: string } {
    response.clearCookie(this.authConfig.cookieName, {
      ...this.authConfig.cookieOptions,
      maxAge: undefined,
    });
    return { message: 'La sesión se ha cerrado correctamente.' };
  }

  /** Returns the current principal so clients can revalidate a restored session. */
  @ApiCookieAuth('cookieAuth')
  @Get('me')
  @ApiOperation({ summary: 'Consultar el usuario de la sesión actual' })
  @ApiResponse({ status: 200, description: 'Sesión activa' })
  @ApiResponse({ status: 401, description: 'Sesión ausente, inválida o vencida' })
  me(
    @CurrentUser() user: AuthenticatedPrincipal,
  ): { id: string; email: string } {
    return { id: user.sub, email: user.email };
  }
}
