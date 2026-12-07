import {
    Body,
    Controller,
    Get,
    Param,
    NotFoundException,
    Post,
    Patch,
    Delete,
} from '@nestjs/common';

import { ProductsService } from './products.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';

@Controller('products')
export class ProductsController {
    constructor(
        private readonly productsService: ProductsService,
    ) {}

    @Get()
    findAll() {
        return this.productsService.findAll();
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        const product = await this.productsService.findOne(id);

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        return product;
    }

    @Post()
    create(@Body() createProductDto: CreateProductDto) {
        return this.productsService.create(createProductDto);
    }

    @Patch(':id')
    async update(
        @Param('id') id: string,
        @Body() updateProductDto: UpdateProductDto,
    ) {
        const product = await this.productsService.update(
            id,
            updateProductDto,
        );

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        return product;
    }
    @Delete(':id')
    async delete(@Param('id') id: string) {
        const deleted = await this.productsService.delete(id);

        if (!deleted) {
            throw new NotFoundException('Product not found');
        }

        return {
            message: 'Product deleted successfully',
        };
    }
}