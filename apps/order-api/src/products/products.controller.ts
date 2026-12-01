import {
    Body,
    Controller, 
    Get, 
    Param, 
    NotFoundException,
    Post
} from '@nestjs/common';

import { ProductsService } from './products.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';

@Controller('products')
export class ProductsController {

    constructor(
        private readonly productsService: ProductsService
    ) {}

    @Get()
    findAll() {
        return this.productsService.findAll();
    }

    @Get(':id')
    findOne(@Param('id') id: string) {

        const product = this.productsService.findOne(id);

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        return product;
    }
    @Post()
    create(@Body() createProductDto: CreateProductDto) {
        return this.productsService.create(createProductDto);
    }
}
