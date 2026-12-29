import { Money } from '../../../../shared/domain/value-objects/money.vo';
import { TaxRate } from '../../../../shared/domain/value-objects/tax-rate.vo';
import { InvoiceNumber } from './invoice-number.vo';
import { Quantity } from './quantity.vo';

describe('Invoice & Shared Value Objects', () => {
  describe('Money', () => {
    it('suma exactamente importes decimales sin error de punto flotante', () => {
      const a = Money.from('0.10');
      const b = Money.from('0.20');
      expect(a.add(b).toString()).toBe('0.30');
    });

    it('mantiene mensajes específicos para precios y cálculos monetarios inválidos', () => {
      expect(() => Money.from('-0.01', 'unitPrice')).toThrow(
        'El precio del producto debe ser mayor o igual a cero.',
      );
      expect(() => Money.from('abc', 'subtotal')).toThrow(
        'subtotal debe ser un importe decimal válido.',
      );
    });

    it('rechaza importes que no caben en la base de datos, también al operar', () => {
      const max = Money.from('9999999999.99');
      expect(() => Money.from('10000000000.00')).toThrow('supera el máximo');
      expect(() => max.add(Money.from('0.01'))).toThrow('supera el máximo');
      expect(() => max.multiplyByDecimal(Quantity.from('2').toDecimal())).toThrow('supera el máximo');
    });

    it('rechaza cantidades que no caben en la base de datos', () => {
      expect(Quantity.from('999999999.999').toString()).toBe('999999999.999');
      expect(() => Quantity.from('1000000000')).toThrow('supera el máximo');
    });

    it('rechaza valores negativos y cadenas no numéricas', () => {
      expect(() => Money.from('-0.01')).toThrow();
      expect(() => Money.from('abc')).toThrow();
    });
  });

  describe('TaxRate', () => {
    it('acepta únicamente tasas ITBMS 0, 7, 10 y 15', () => {
      expect(TaxRate.from('0').toString()).toBe('0.00');
      expect(TaxRate.from('7').toString()).toBe('7.00');
      expect(TaxRate.from('10.00').toString()).toBe('10.00');
      expect(TaxRate.from('15').toString()).toBe('15.00');
    });

    it('rechaza tasas fuera del catálogo MVP', () => {
      expect(() => TaxRate.from('5')).toThrow(
        'Selecciona un porcentaje de ITBMS válido.',
      );
      expect(() => TaxRate.from('12.5')).toThrow();
      expect(() => TaxRate.from('-7')).toThrow();
    });
  });

  describe('Quantity', () => {
    it('permite cantidades fraccionarias hasta 3 decimales', () => {
      expect(Quantity.from('1').toString()).toBe('1.000');
      expect(Quantity.from('1.5').toString()).toBe('1.500');
      expect(Quantity.from('0.750').toString()).toBe('0.750');
    });

    it('rechaza cero, negativos y más de 3 decimales', () => {
      expect(() => Quantity.from('0')).toThrow();
      expect(() => Quantity.from('-2')).toThrow();
      expect(() => Quantity.from('1.2345')).toThrow();
    });
  });

  describe('InvoiceNumber', () => {
    it('formatea INV-AAAA-000001 con 6 dígitos', () => {
      expect(InvoiceNumber.fromParts(2026, 1).format()).toBe('INV-2026-000001');
      expect(InvoiceNumber.fromParts(2027, 42).format()).toBe('INV-2027-000042');
      expect(InvoiceNumber.parse('INV-2026-123456').sequence).toBe(123456);
    });

    it('rechaza años, consecutivos o formatos inválidos', () => {
      expect(() => InvoiceNumber.fromParts(1800, 1)).toThrow();
      expect(() => InvoiceNumber.fromParts(2026, 0)).toThrow();
      expect(() => InvoiceNumber.parse('FAC-2026-000001')).toThrow();
    });
  });
});
