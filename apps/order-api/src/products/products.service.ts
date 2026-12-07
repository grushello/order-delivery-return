import { Injectable,
    ConflictException
 } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { isCastError } from '../mercury/mercury.utils.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { ProductResponseDto } from './dto/product-response.dto.js';
import { Product } from './schemas/product.schema.js';
import { UpdateProductDto } from './dto/update-product.dto.js';

@Injectable()
export class ProductsService {
    constructor(
        @InjectModel(Product.name)
        private readonly productModel: Model<Product>,
    ) {}

    private toResponseDto(product: any): ProductResponseDto {
        return {
            id: product._id.toString(),
            name: product.name,
            description: product.description,
            price: product.price,
            sku: product.sku,
            stock: product.stock,
            createdAt: product.createdAt,
            updatedAt: product.updatedAt,
        };
    }

    async findAll(): Promise<ProductResponseDto[]> {
        const products = await this.productModel.find().exec();

        return products.map(product => this.toResponseDto(product));
    }

    async findOne(id: string): Promise<ProductResponseDto | null> {
        try {
            const product = await this.productModel.findById(id).exec();

            return product ? this.toResponseDto(product) : null;
        } catch (error) {
            if (isCastError(error)) {
                return null;
            }
            throw error;
        }
    }

    async create(
    createProductDto: CreateProductDto,
): Promise<ProductResponseDto> {
    try {
        const createdProduct = new this.productModel(createProductDto);
        const savedProduct = await createdProduct.save();

        return this.toResponseDto(savedProduct);
    } catch (error) {
        if (isDuplicateKeyError(error)) {
            throw new ConflictException(
                'A product with this SKU already exists',
            );
        }

        throw error;
    }
}
    async update(
        id: string,
        updateProductDto: UpdateProductDto,
    ): Promise<ProductResponseDto | null> {
        try {
            const updatedProduct = await this.productModel
                .findByIdAndUpdate(
                    id,
                    updateProductDto,
                    {
                        new: true,
                        runValidators: true,
                    },
                )
                .exec();

            return updatedProduct
                ? this.toResponseDto(updatedProduct)
                : null;
        } catch (error) {
            if (isCastError(error)) {
                return null;
            }
            throw error;
        }
    }
    async delete(id: string): Promise<boolean> {
        try {
            const result = await this.productModel
                .findByIdAndDelete(id)
                .exec();

            return result !== null;
        } catch (error) {
            if (isCastError(error)) {
                return false;
            }
            throw error;
        }
    }
}

function isDuplicateKeyError(
    error: unknown,
): error is { code: number } {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
    );
}