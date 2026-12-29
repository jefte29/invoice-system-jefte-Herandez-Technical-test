import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError } from '../../domain/errors/domain.error';

interface ErrorResponseBody {
  statusCode: number;
  code: string;
  message: string;
  path: string;
  timestamp: string;
}

interface InternalServerErrorResponseBody {
  statusCode: HttpStatus.INTERNAL_SERVER_ERROR;
  message: string;
}

const SPECIFIC_DOMAIN_VALIDATION_CODES = new Set([
  'INVALID_AMOUNT',
  'NEGATIVE_AMOUNT',
  'NEGATIVE_CALCULATION_RESULT',
  'NEGATIVE_PRICE',
  'INVALID_TAX_RATE',
  'INVALID_INVOICE_DATES',
  'INVOICE_LINES_REQUIRED',
  'INVALID_INVOICE_QUANTITY',
  'CANCELLATION_REASON_REQUIRED',
  'INVALID_REPORT_PERIOD',
  'AMOUNT_OUT_OF_RANGE',
  'QUANTITY_OUT_OF_RANGE',
]);

const SPECIFIC_VALIDATION_MESSAGES = new Set([
  'El precio del producto debe ser mayor o igual a cero.',
  'Selecciona un porcentaje de ITBMS válido.',
  'quantity debe ser un decimal positivo con máximo 3 decimales.',
  'unitPrice debe ser un decimal no negativo con máximo 2 decimales.',
  'taxRate debe ser 0, 7, 10 o 15 (opcionalmente con .00).',
  'Agrega al menos un producto o servicio antes de guardar la factura.',
  'La cantidad debe ser mayor que cero y tener como máximo tres decimales.',
  'Verifica las fechas de emisión y vencimiento de la factura.',
  'Indica el motivo de anulación de la factura.',
  'Indica los meses del reporte con el formato AAAA-MM.',
]);

@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    if (
      exception instanceof DomainError &&
      exception.statusHint < HttpStatus.INTERNAL_SERVER_ERROR
    ) {
      const payload: ErrorResponseBody = {
        statusCode: exception.statusHint,
        code: exception.code,
        message:
          exception.statusHint === HttpStatus.BAD_REQUEST
            && !SPECIFIC_DOMAIN_VALIDATION_CODES.has(exception.code)
            ? 'Verifica la información ingresada e intenta nuevamente.'
            : exception.message,
        path: request.url,
        timestamp: new Date().toISOString(),
      };
      response.status(exception.statusHint).json(payload);
      return;
    }

    if (
      exception instanceof HttpException &&
      exception.getStatus() < HttpStatus.INTERNAL_SERVER_ERROR
    ) {
      const statusCode = exception.getStatus();
      const body = exception.getResponse();
      let rawMessage: string | string[] | undefined;
      let message = 'Ha ocurrido un error al procesar la solicitud.';

      if (typeof body === 'string') {
        rawMessage = body;
      } else if (body && typeof body === 'object') {
        rawMessage = (body as { message?: string | string[] }).message;
      }

      if (statusCode === HttpStatus.BAD_REQUEST) {
        const messages = Array.isArray(rawMessage)
          ? rawMessage
          : typeof rawMessage === 'string'
            ? [rawMessage]
            : [];
        const specificMessages = [
          ...new Set(
            messages.filter((candidate) =>
              SPECIFIC_VALIDATION_MESSAGES.has(candidate),
            ),
          ),
        ];
        message =
          specificMessages.length > 0
            ? specificMessages.join('; ')
            : 'Verifica la información ingresada e intenta nuevamente.';
      } else if (Array.isArray(rawMessage)) {
        message = rawMessage.join('; ');
      } else if (typeof rawMessage === 'string') {
        message = rawMessage;
      }

      const code =
        statusCode === HttpStatus.BAD_REQUEST
          ? 'VALIDATION_ERROR'
          : statusCode === HttpStatus.NOT_FOUND
            ? 'NOT_FOUND'
            : statusCode === HttpStatus.CONFLICT
              ? 'CONFLICT'
              : 'HTTP_ERROR';

      const payload: ErrorResponseBody = {
        statusCode,
        code,
        message,
        path: request.url,
        timestamp: new Date().toISOString(),
      };
      response.status(statusCode).json(payload);
      return;
    }

    this.logger.error(
      `Unhandled exception on ${request.method} ${request.url}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    const payload: InternalServerErrorResponseBody = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Ocurrió un problema al procesar tu solicitud. Inténtalo nuevamente.',
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(payload);
  }
}
