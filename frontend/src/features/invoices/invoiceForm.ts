import type { CreateInvoiceInput, Invoice } from '../../types/invoice'
import { addDays, todayInPanama } from '../../utils/format'
import { PRICE_PATTERN, QUANTITY_PATTERN } from '../../utils/preview'

export interface LineDraft {
  key: number
  productId: string
  quantity: string
  unitPrice: string
  taxRate: string
}

export interface FormValues {
  customerId: string
  issueDate: string
  dueDate: string
  lines: LineDraft[]
}

/** Errores indexados por id del control. */
export type FormErrors = Record<string, string>

let nextKey = 0

export function emptyLine(): LineDraft {
  return { key: nextKey++, productId: '', quantity: '1', unitPrice: '', taxRate: '' }
}

export function initialValues(invoice?: Invoice): FormValues {
  if (!invoice) {
    const today = todayInPanama()
    return { customerId: '', issueDate: today, dueDate: addDays(today, 30), lines: [emptyLine()] }
  }
  return {
    customerId: invoice.customerId,
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate,
    // Se conservan el precio y la tasa guardados, no los del catálogo actual
    lines: invoice.lines.map((line) => ({
      key: nextKey++,
      productId: line.productId,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      taxRate: line.taxRate,
    })),
  }
}

export function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  if (!values.customerId) errors.customerId = 'Selecciona un cliente.'
  if (!values.issueDate) errors.issueDate = 'Indica la fecha de emisión.'
  if (!values.dueDate) errors.dueDate = 'Indica la fecha de vencimiento.'
  else if (values.dueDate < values.issueDate) {
    errors.dueDate = 'No puede ser anterior a la fecha de emisión.'
  }

  for (const line of values.lines) {
    if (!line.productId) errors[`product-${line.key}`] = 'Selecciona un producto o servicio.'
    if (!QUANTITY_PATTERN.test(line.quantity)) {
      errors[`quantity-${line.key}`] = 'Mayor que cero, con hasta 3 decimales.'
    }
    if (!PRICE_PATTERN.test(line.unitPrice)) {
      errors[`price-${line.key}`] = 'Cero o más, con hasta 2 decimales.'
    }
    if (!line.taxRate) errors[`tax-${line.key}`] = 'Selecciona la tasa.'
  }
  return errors
}

export function toInput({ customerId, issueDate, dueDate, lines }: FormValues): CreateInvoiceInput {
  return {
    customerId,
    issueDate,
    dueDate,
    lines: lines.map(({ productId, quantity, unitPrice, taxRate }) => ({
      productId,
      quantity,
      unitPrice,
      taxRate,
    })),
  }
}
