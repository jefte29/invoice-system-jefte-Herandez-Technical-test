import { validate } from 'class-validator';
import { CreateProductDto } from './product.dto';

/** Construye un DTO de producto válido y modifica únicamente el dato financiero indicado. */
function makeProductDto(
  financialInput: Pick<CreateProductDto, 'unitPrice' | 'taxRate'>,
): CreateProductDto {
  return Object.assign(new CreateProductDto(), {
    code: 'QA-PRODUCT',
    name: 'Producto de prueba',
    unitPrice: '10.00',
    taxRate: '7.00',
    ...financialInput,
  });
}

describe('CreateProductDto financial validations', () => {
  it('uses the specific message for a negative price', async () => {
    const errors = await validate(
      makeProductDto({ unitPrice: '-1.00', taxRate: '7.00' }),
    );
    const unitPriceError = errors.find((error) => error.property === 'unitPrice');

    expect(Object.values(unitPriceError?.constraints ?? {})).toContain(
      'El precio del producto debe ser mayor o igual a cero.',
    );
  });

  it('does not label malformed prices as negative', async () => {
    const errors = await validate(
      makeProductDto({ unitPrice: 'no-es-decimal', taxRate: '7.00' }),
    );
    const unitPriceError = errors.find((error) => error.property === 'unitPrice');

    expect(Object.values(unitPriceError?.constraints ?? {})).not.toContain(
      'El precio del producto debe ser mayor o igual a cero.',
    );
  });

  it('uses the specific message for an unsupported ITBMS rate', async () => {
    const errors = await validate(
      makeProductDto({ unitPrice: '10.00', taxRate: '5.00' }),
    );
    const taxRateError = errors.find((error) => error.property === 'taxRate');

    expect(Object.values(taxRateError?.constraints ?? {})).toContain(
      'Selecciona un porcentaje de ITBMS válido.',
    );
  });
});
