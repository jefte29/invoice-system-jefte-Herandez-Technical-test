export enum InvoiceStatus {
  BORRADOR = 'BORRADOR',
  EMITIDA = 'EMITIDA',
  PAGADA = 'PAGADA',
  ANULADA = 'ANULADA',
}

export enum InvoiceEvent {
  EMITIR = 'EMITIR',
  PAGAR = 'PAGAR',
  ANULAR = 'ANULAR',
}
