export const MONTHLY_REPORT_READER = Symbol('MONTHLY_REPORT_READER');

export interface MonthlyReportFilter {
  /** Primer mes del período (YYYY-MM), incluido. */
  fromMonth: string;
  /** Último mes del período (YYYY-MM), incluido. */
  toMonth: string;
  customerId?: string;
}

export interface MonthlyReportRow {
  month: string;
  customerId: string;
  customerName: string;
  invoiceCount: number;
  invoicedTotal: string;
  collectedTotal: string;
  pendingTotal: string;
}

/** Puerto de solo lectura: no expone ninguna operación que modifique facturas. */
export interface MonthlyReportReader {
  read(filter: MonthlyReportFilter): Promise<MonthlyReportRow[]>;
}
