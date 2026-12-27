import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CancelInvoiceUseCase } from '../../application/use-cases/cancel-invoice.use-case';
import { CreateDraftInvoiceUseCase } from '../../application/use-cases/create-draft-invoice.use-case';
import { IssueInvoiceUseCase } from '../../application/use-cases/issue-invoice.use-case';
import { PayInvoiceUseCase } from '../../application/use-cases/pay-invoice.use-case';
import {
  GetInvoiceByIdUseCase,
  ListInvoicesUseCase,
} from '../../application/use-cases/query-invoices.use-case';
import { UpdateDraftInvoiceUseCase } from '../../application/use-cases/update-draft-invoice.use-case';
import {
  CancelInvoiceDto,
  CreateInvoiceDto,
  InvoiceResponseDto,
  ListInvoicesQueryDto,
  PaginatedInvoicesResponseDto,
  UpdateDraftInvoiceDto,
} from '../dtos/invoice.dto';

@ApiTags('Invoices')
@Controller('invoices')
export class InvoicesController {
  constructor(
    private readonly createDraftInvoice: CreateDraftInvoiceUseCase,
    private readonly getInvoiceById: GetInvoiceByIdUseCase,
    private readonly listInvoices: ListInvoicesUseCase,
    private readonly updateDraftInvoice: UpdateDraftInvoiceUseCase,
    private readonly issueInvoice: IssueInvoiceUseCase,
    private readonly payInvoice: PayInvoiceUseCase,
    private readonly cancelInvoice: CancelInvoiceUseCase,
  ) {}

  /** Crea un borrador y calcula sus importes usando los datos actuales del catálogo. */
  @Post()
  @ApiOperation({ summary: 'Crear una factura en estado BORRADOR' })
  @ApiResponse({ status: 201, type: InvoiceResponseDto })
  async create(@Body() dto: CreateInvoiceDto): Promise<InvoiceResponseDto> {
    const invoice = await this.createDraftInvoice.execute(dto);
    return InvoiceResponseDto.fromDomain(invoice);
  }

  /** Lista facturas paginadas, filtrando opcionalmente por estado y cliente. */
  @Get()
  @ApiOperation({ summary: 'Listar facturas con paginación y filtros por estado y cliente' })
  @ApiResponse({ status: 200, type: PaginatedInvoicesResponseDto })
  async findAll(@Query() query: ListInvoicesQueryDto): Promise<PaginatedInvoicesResponseDto> {
    const result = await this.listInvoices.execute({
      page: query.page,
      pageSize: query.pageSize,
      status: query.status,
      customerId: query.customerId,
    });
    return {
      ...result,
      items: result.items.map((invoice) => InvoiceResponseDto.fromDomain(invoice)),
    };
  }

  /** Obtiene una factura por UUID junto con sus líneas. */
  @Get(':id')
  @ApiOperation({ summary: 'Obtener una factura por ID con sus líneas' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  @ApiResponse({ status: 404, description: 'Factura no encontrada' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<InvoiceResponseDto> {
    const invoice = await this.getInvoiceById.execute(id);
    return InvoiceResponseDto.fromDomain(invoice);
  }

  /** Actualiza los datos y líneas de una factura únicamente mientras sea borrador. */
  @Patch(':id')
  @ApiOperation({ summary: 'Editar una factura mientras esté en estado BORRADOR' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  @ApiResponse({ status: 409, description: 'La factura no es editable fuera de BORRADOR' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDraftInvoiceDto,
  ): Promise<InvoiceResponseDto> {
    const invoice = await this.updateDraftInvoice.execute({
      id,
      customerId: dto.customerId,
      issueDate: dto.issueDate,
      dueDate: dto.dueDate,
      lines: dto.lines,
    });
    return InvoiceResponseDto.fromDomain(invoice);
  }

  /** Emite un borrador y asigna el siguiente número consecutivo anual. */
  @Post(':id/issue')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Emitir factura y asignar número consecutivo INV-AAAA-000001' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  @ApiResponse({ status: 409, description: 'Transición de estado inválida' })
  @ApiResponse({ status: 422, description: 'Fecha de emisión futura o datos inválidos' })
  async issue(@Param('id', ParseUUIDPipe) id: string): Promise<InvoiceResponseDto> {
    const invoice = await this.issueInvoice.execute(id);
    return InvoiceResponseDto.fromDomain(invoice);
  }

  /** Marca como pagada una factura que ya fue emitida. */
  @Post(':id/pay')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Marcar una factura EMITIDA como PAGADA' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  @ApiResponse({ status: 409, description: 'Transición de estado inválida' })
  async pay(@Param('id', ParseUUIDPipe) id: string): Promise<InvoiceResponseDto> {
    const invoice = await this.payInvoice.execute(id);
    return InvoiceResponseDto.fromDomain(invoice);
  }

  /** Anula una factura emitida y registra el motivo opcional. */
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Anular una factura EMITIDA con motivo opcional' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  @ApiResponse({ status: 409, description: 'Transición de estado inválida' })
  async cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelInvoiceDto,
  ): Promise<InvoiceResponseDto> {
    const invoice = await this.cancelInvoice.execute(id, dto.reason);
    return InvoiceResponseDto.fromDomain(invoice);
  }
}
