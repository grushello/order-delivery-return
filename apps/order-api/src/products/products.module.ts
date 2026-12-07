import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ProductsController } from './products.controller.js';
import { ProductsFunctions } from './products.functions.js';
import { ProductsService } from './products.service.js';

import { Product, ProductSchema } from './schemas/product.schema.js';

@Module({
  imports: [
        MongooseModule.forFeature([
            {
                name: Product.name,
                schema: ProductSchema,
            },
        ]),
    ],
  controllers: [ProductsController],
  providers: [ProductsService, ProductsFunctions]
})
export class ProductsModule {}
