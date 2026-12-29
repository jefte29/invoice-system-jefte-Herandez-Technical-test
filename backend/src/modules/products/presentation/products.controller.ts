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
  CreateProductUseCase,
  DeleteProductUseCase,
  GetProductByIdUseCase,
  ListProductsUseCase,
  UpdateProductUseCase,
} from '../application/product.use-cases';
import {
  CreateProductDto,
  ProductDeleteResponseDto,
  ProductResponseDto,
  UpdateProductDto,
} from './product.dto';

@ApiTags('Products')
@ApiCookieAuth('cookieAuth')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly createProduct: CreateProductUseCase,
    private readonly getProductById: GetProductByIdUseCase,
    private readonly listProducts: ListProductsUseCase,
    private readonly updateProduct: UpdateProductUseCase,
    private readonly deleteProduct: DeleteProductUseCase,
  ) {}

  /* Crea un producto o servicio y rechaza códigos duplicados. */
  @Post()
  @ApiOperation({ summary: 'Crear un producto o servicio' })
  @ApiResponse({ status: 201, type: ProductResponseDto })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 409, description: 'Código duplicado' })
  async create(@Body() dto: CreateProductDto): Promise<ProductResponseDto> {
    const product = await this.createProduct.execute(dto);
    return ProductResponseDto.fromDomain(product);
  }

  /* Devuelve la lista completa de productos y servicios. */
  @Get()
  @ApiOperation({ summary: 'Listar todos los productos y servicios' })
  @ApiResponse({ status: 200, type: [ProductResponseDto] })
  async findAll(): Promise<ProductResponseDto[]> {
    const products = await this.listProducts.execute();
    return products.map((product) => ProductResponseDto.fromDomain(product));
  }

  /* Busca un producto por UUID y devuelve 404 si no existe. */
  @Get(':id')
  @ApiOperation({ summary: 'Obtener un producto/servicio por ID' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  @ApiResponse({ status: 400, description: 'Identificador inválido' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<ProductResponseDto> {
    const product = await this.getProductById.execute(id);
    return ProductResponseDto.fromDomain(product);
  }

  /* Actualiza los campos proporcionados de un producto o servicio. */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un producto o servicio' })
  @ApiResponse({ status: 200, type: ProductResponseDto })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  @ApiResponse({ status: 409, description: 'Código duplicado' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ): Promise<ProductResponseDto> {
    const product = await this.updateProduct.execute({
      id,
      code: dto.code,
      name: dto.name,
      description: dto.description,
      unitPrice: dto.unitPrice,
      taxRate: dto.taxRate,
    });
    return ProductResponseDto.fromDomain(product);
  }

  /* Elimina un producto o servicio solo si no aparece en facturas. */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Eliminar un producto/servicio no usado en facturas' })
  @ApiResponse({ status: 200, type: ProductDeleteResponseDto })
  @ApiResponse({ status: 400, description: 'Identificador inválido' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  @ApiResponse({ status: 409, description: 'Producto asociado a facturas' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProductDeleteResponseDto> {
    await this.deleteProduct.execute(id);
    return { message: 'El producto se ha eliminado correctamente.' };
  }
}
