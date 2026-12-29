import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  CreateCustomerUseCase,
  DeleteCustomerUseCase,
  GetCustomerByIdUseCase,
  ListCustomersUseCase,
  UpdateCustomerUseCase,
} from '../application/customer.use-cases';
import {
  CustomerDeleteResponseDto,
  CreateCustomerDto,
  CustomerResponseDto,
  CustomerUpdateResponseDto,
  UpdateCustomerDto,
} from './customer.dto';

@ApiTags('Customers')
@ApiCookieAuth('cookieAuth')
@Controller('customers')
export class CustomersController {
  constructor(
    private readonly createCustomer: CreateCustomerUseCase,
    private readonly getCustomerById: GetCustomerByIdUseCase,
    private readonly listCustomers: ListCustomersUseCase,
    private readonly updateCustomer: UpdateCustomerUseCase,
    private readonly deleteCustomer: DeleteCustomerUseCase,
  ) {}

  /** Crea un cliente y rechaza identificaciones fiscales duplicadas. */
  @Post()
  @ApiOperation({ summary: 'Crear un cliente' })
  @ApiResponse({ status: 201, type: CustomerResponseDto })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 409, description: 'Identificación fiscal duplicada' })
  async create(@Body() dto: CreateCustomerDto): Promise<CustomerResponseDto> {
    const customer = await this.createCustomer.execute(dto);
    return CustomerResponseDto.fromDomain(customer);
  }

  /** Devuelve la lista completa de clientes. */
  @Get()
  @ApiOperation({ summary: 'Listar todos los clientes' })
  @ApiResponse({ status: 200, type: [CustomerResponseDto] })
  async findAll(): Promise<CustomerResponseDto[]> {
    const customers = await this.listCustomers.execute();
    return customers.map((customer) => CustomerResponseDto.fromDomain(customer));
  }

  /** Busca un cliente por UUID y devuelve 404 si no existe. */
  @Get(':id')
  @ApiOperation({ summary: 'Obtener un cliente por ID' })
  @ApiResponse({ status: 200, type: CustomerResponseDto })
  @ApiResponse({ status: 400, description: 'Identificador inválido' })
  @ApiResponse({ status: 404, description: 'Cliente no encontrado' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<CustomerResponseDto> {
    const customer = await this.getCustomerById.execute(id);
    return CustomerResponseDto.fromDomain(customer);
  }

  /** Actualiza los campos proporcionados de un cliente existente. */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un cliente' })
  @ApiResponse({ status: 200, type: CustomerUpdateResponseDto })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 404, description: 'Cliente no encontrado' })
  @ApiResponse({ status: 409, description: 'Identificación fiscal duplicada' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCustomerDto,
  ): Promise<CustomerUpdateResponseDto> {
    const changedFields = Object.keys(dto);
    const customer = await this.updateCustomer.execute({
      id,
      name: dto.name,
      taxId: dto.taxId,
      email: dto.email,
      address: dto.address,
      phone: dto.phone,
    });
    const message =
      changedFields.length === 1
        ? `Se ha modificado el campo "${changedFields[0]}" correctamente.`
        : changedFields.length > 1
          ? `Se han modificado correctamente los campos: ${changedFields.join(', ')}.`
          : 'No se modificó ningún campo.';

    return Object.assign(
      new CustomerUpdateResponseDto(),
      CustomerResponseDto.fromDomain(customer),
      { message },
    );
  }

  /** Elimina un cliente solo si no tiene facturas asociadas. */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Eliminar un cliente sin facturas asociadas' })
  @ApiResponse({ status: 200, type: CustomerDeleteResponseDto })
  @ApiResponse({ status: 400, description: 'Identificador inválido' })
  @ApiResponse({ status: 404, description: 'Cliente no encontrado' })
  @ApiResponse({ status: 409, description: 'Cliente con facturas asociadas' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CustomerDeleteResponseDto> {
    await this.deleteCustomer.execute(id);
    return { message: 'El cliente se ha eliminado correctamente.' };
  }
}
