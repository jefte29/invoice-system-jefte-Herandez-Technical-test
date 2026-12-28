import { ArgumentsHost, BadRequestException, Logger } from '@nestjs/common';
import { DomainError } from '../../domain/errors/domain.error';
import { DomainExceptionFilter } from './domain-exception.filter';

/** Construye el host HTTP mínimo que consume el filtro de excepciones. */
function createHttpHost() {
  const request = { method: 'GET', url: '/api/customers/customer-id' };
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as unknown as ArgumentsHost;

  return { host, response };
}

describe('DomainExceptionFilter', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('devuelve el mensaje público genérico para errores de validación 400', () => {
    const filter = new DomainExceptionFilter();
    const { host, response } = createHttpHost();

    filter.catch(new BadRequestException(['email must be valid']), host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Verifica la información ingresada e intenta nuevamente.',
      }),
    );
  });

  it('usa el mismo mensaje público para validaciones de dominio 400', () => {
    const filter = new DomainExceptionFilter();
    const { host, response } = createHttpHost();

    filter.catch(
      new DomainError('VALIDATION_ERROR', 'El nombre del cliente es obligatorio.', 400),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Verifica la información ingresada e intenta nuevamente.',
      }),
    );
  });

  it('conserva mensajes específicos de validación financiera', () => {
    const filter = new DomainExceptionFilter();
    const specificMessages = [
      'El precio del producto debe ser mayor o igual a cero.',
      'Selecciona un porcentaje de ITBMS válido.',
      'quantity debe ser un decimal positivo con máximo 3 decimales.',
      'unitPrice debe ser un decimal no negativo con máximo 2 decimales.',
      'taxRate debe ser 0, 7, 10 o 15 (opcionalmente con .00).',
      'Agrega al menos un producto o servicio antes de guardar la factura.',
      'La cantidad debe ser mayor que cero y tener como máximo tres decimales.',
      'Verifica las fechas de emisión y vencimiento de la factura.',
      'Indica el motivo de anulación de la factura.',
    ];

    for (const message of specificMessages) {
      const { host, response } = createHttpHost();
      filter.catch(new BadRequestException([message]), host);
      expect(response.status).toHaveBeenCalledWith(400);
      expect(response.json).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 400, message }),
      );
    }
  });

  it('conserva errores financieros tipados del dominio', () => {
    const filter = new DomainExceptionFilter();
    const { host, response } = createHttpHost();
    const message = 'Selecciona un porcentaje de ITBMS válido.';

    filter.catch(new DomainError('INVALID_TAX_RATE', message, 400), host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: 'INVALID_TAX_RATE',
        message,
      }),
    );
  });

  it('conserva errores tipados de validación de factura', () => {
    const filter = new DomainExceptionFilter();
    const typedErrors = [
      [
        'INVALID_INVOICE_DATES',
        'Verifica las fechas de emisión y vencimiento de la factura.',
      ],
      [
        'INVOICE_LINES_REQUIRED',
        'Agrega al menos un producto o servicio antes de guardar la factura.',
      ],
      [
        'INVALID_INVOICE_QUANTITY',
        'La cantidad debe ser mayor que cero y tener como máximo tres decimales.',
      ],
      [
        'CANCELLATION_REASON_REQUIRED',
        'Indica el motivo de anulación de la factura.',
      ],
    ] as const;

    for (const [code, message] of typedErrors) {
      const { host, response } = createHttpHost();
      filter.catch(new DomainError(code, message, 400), host);
      expect(response.status).toHaveBeenCalledWith(400);
      expect(response.json).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 400, code, message }),
      );
    }
  });

  it('conserva los errores de dominio esperados en lugar de ocultarlos', () => {
    const filter = new DomainExceptionFilter();
    const { host, response } = createHttpHost();

    filter.catch(
      new DomainError(
        'RESOURCE_IN_USE',
        'No es posible eliminar este cliente porque tiene facturas asociadas.',
        409,
      ),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(409);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        code: 'RESOURCE_IN_USE',
        message: 'No es posible eliminar este cliente porque tiene facturas asociadas.',
      }),
    );
  });

  it('responde errores inesperados con solo statusCode y message', () => {
    const loggerError = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    const filter = new DomainExceptionFilter();
    const { host, response } = createHttpHost();

    filter.catch(new Error('database connection details'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    const payload = response.json.mock.calls[0][0] as Record<string, unknown>;
    expect(payload).toEqual({
      statusCode: 500,
      message: 'Ocurrió un problema al procesar tu solicitud. Inténtalo nuevamente.',
    });
    expect(Object.keys(payload).sort()).toEqual(['message', 'statusCode']);
    expect(JSON.stringify(payload)).not.toContain('database connection details');
    expect(loggerError).toHaveBeenCalled();
  });
});
