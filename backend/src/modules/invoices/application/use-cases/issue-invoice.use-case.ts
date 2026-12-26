import { Inject, Injectable } from '@nestjs/common';
import { Invoice } from '../../domain/entities/invoice.entity';
import {
  ISSUE_INVOICE_PORT,
  type IssueInvoicePort,
} from '../ports/issue-invoice.port';

@Injectable()
export class IssueInvoiceUseCase {
  constructor(
    @Inject(ISSUE_INVOICE_PORT)
    private readonly issueInvoicePort: IssueInvoicePort,
  ) {}

  async execute(id: string, now?: Date): Promise<Invoice> {
    return this.issueInvoicePort.issueDraftWithNextNumber(id, now);
  }
}
