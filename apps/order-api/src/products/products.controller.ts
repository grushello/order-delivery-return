import {
    Body,
    Controller,
    Get,
    Param,
    Post,
    Patch,
    Delete,
} from '@nestjs/common';

import { MercuryService } from '../mercury/mercury.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { ProductResponseDto } from './dto/product-response.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { PRODUCT_ROUTES } from './products.functions.js';

@Controller('products')
export class ProductsController {
    constructor(
        private readonly mercuryService: MercuryService,
    ) {}

    @Get()
    findAll() {
        return this.mercuryService.request<ProductResponseDto[]>(
            PRODUCT_ROUTES.LIST,
        );
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.mercuryService.request<ProductResponseDto>(
            PRODUCT_ROUTES.GET,
            undefined,
            { headers: { id } },
        );
    }

    @Post()
    create(@Body() createProductDto: CreateProductDto) {
        return this.mercuryService.request<ProductResponseDto>(
            PRODUCT_ROUTES.CREATE,
            createProductDto,
        );
    }

    @Patch(':id')
    update(
        @Param('id') id: string,
        @Body() updateProductDto: UpdateProductDto,
    ) {
        return this.mercuryService.request<ProductResponseDto>(
            PRODUCT_ROUTES.UPDATE,
            updateProductDto,
            { headers: { id } },
        );
    }

    @Delete(':id')
    delete(@Param('id') id: string) {
        return this.mercuryService.request<{ message: string }>(
            PRODUCT_ROUTES.DELETE,
            undefined,
            { headers: { id } },
        );
    }
}