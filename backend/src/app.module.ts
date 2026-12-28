import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CustomersModule } from './modules/customers/customers.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { ProductsModule } from './modules/products/products.module';
import { ReportsModule } from './modules/reports/reports.module';
import { PrismaModule } from './shared/infrastructure/prisma/prisma.module';
import { HealthController } from './shared/presentation/health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    CustomersModule,
    ProductsModule,
    InvoicesModule,
    ReportsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
