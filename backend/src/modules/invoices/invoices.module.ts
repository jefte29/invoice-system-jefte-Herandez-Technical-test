import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { ProductsModule } from '../products/products.module';
import { INVOICE_REPOSITORY } from './application/ports/invoice.repository';
import { ISSUE_INVOICE_PORT } from './application/ports/issue-invoice.port';
import { CancelInvoiceUseCase } from './application/use-cases/cancel-invoice.use-case';
import { CreateDraftInvoiceUseCase } from './application/use-cases/create-draft-invoice.use-case';
import { IssueInvoiceUseCase } from './application/use-cases/issue-invoice.use-case';
import { PayInvoiceUseCase } from './application/use-cases/pay-invoice.use-case';
import {
  GetInvoiceByIdUseCase,
  ListInvoicesUseCase,
} from './application/use-cases/query-invoices.use-case';
import { UpdateDraftInvoiceUseCase } from './application/use-cases/update-draft-invoice.use-case';
import { PrismaInvoiceRepository } from './infrastructure/persistence/prisma/prisma-invoice.repository';
import { PrismaIssueInvoiceAdapter } from './infrastructure/persistence/prisma/prisma-issue-invoice.adapter';
import { InvoicesController } from './presentation/controllers/invoices.controller';

@Module({
  imports: [CustomersModule, ProductsModule],
  controllers: [InvoicesController],
  providers: [
    {
      provide: INVOICE_REPOSITORY,
      useClass: PrismaInvoiceRepository,
    },
    {
      provide: ISSUE_INVOICE_PORT,
      useClass: PrismaIssueInvoiceAdapter,
    },
    CreateDraftInvoiceUseCase,
    GetInvoiceByIdUseCase,
    ListInvoicesUseCase,
    UpdateDraftInvoiceUseCase,
    IssueInvoiceUseCase,
    PayInvoiceUseCase,
    CancelInvoiceUseCase,
  ],
})
export class InvoicesModule {}
