import { Module } from '@nestjs/common';
import { CUSTOMER_REPOSITORY } from './application/customer.repository';
import {
  CreateCustomerUseCase,
  DeleteCustomerUseCase,
  GetCustomerByIdUseCase,
  ListCustomersUseCase,
  UpdateCustomerUseCase,
} from './application/customer.use-cases';
import { PrismaCustomerRepository } from './infrastructure/prisma-customer.repository';
import { CustomersController } from './presentation/customers.controller';

@Module({
  controllers: [CustomersController],
  providers: [
    {
      provide: CUSTOMER_REPOSITORY,
      useClass: PrismaCustomerRepository,
    },
    CreateCustomerUseCase,
    GetCustomerByIdUseCase,
    ListCustomersUseCase,
    UpdateCustomerUseCase,
    DeleteCustomerUseCase,
  ],
  exports: [CUSTOMER_REPOSITORY],
})
export class CustomersModule {}
