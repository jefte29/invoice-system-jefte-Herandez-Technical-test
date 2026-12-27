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
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  CreateCustomerUseCase,
  DeleteCustomerUseCase,
  GetCustomerByIdUseCase,
  ListCustomersUseCase,
  UpdateCustomerUseCase,
} from '../application/customer.use-cases';
import {
  CreateCustomerDto,
  CustomerResponseDto,
  UpdateCustomerDto,
} from './customer.dto';

@ApiTags('Customers')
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
  @ApiResponse({ status: 404, description: 'Cliente no encontrado' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<CustomerResponseDto> {
    const customer = await this.getCustomerById.execute(id);
    return CustomerResponseDto.fromDomain(customer);
  }

  /** Actualiza los campos proporcionados de un cliente existente. */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un cliente' })
  @ApiResponse({ status: 200, type: CustomerResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCustomerDto,
  ): Promise<CustomerResponseDto> {
    const customer = await this.updateCustomer.execute({
      id,
      name: dto.name,
      taxId: dto.taxId,
      email: dto.email,
      address: dto.address,
      phone: dto.phone,
    });
    return CustomerResponseDto.fromDomain(customer);
  }

  /** Elimina un cliente solo si no tiene facturas asociadas. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un cliente sin facturas asociadas' })
  @ApiResponse({ status: 204, description: 'Cliente eliminado' })
  @ApiResponse({ status: 409, description: 'Cliente en uso por facturas' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.deleteCustomer.execute(id);
  }
}
