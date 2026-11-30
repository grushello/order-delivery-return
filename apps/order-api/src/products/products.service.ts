import { Injectable } from '@nestjs/common';
import type { Product } from './interfaces/product.interface.js';

@Injectable()
export class ProductsService {
     private readonly products: Product[] = [
        {
            id: 'P001',
            name: 'Running Shoes',
            description: 'Comfortable running shoes',
            price: 89.99,
            sku: 'SHOE-001',
            stock: 25
        },
        {
            id: 'P002',
            name: 'Sports T-Shirt',
            description: 'Breathable sports t-shirt',
            price: 29.99,
            sku: 'SHIRT-001',
            stock: 50
        }
    ];

    findAll(): Product[] {
        return this.products;
    }

    findOne(id: string): Product | undefined {
        return this.products.find(
            product => product.id === id
        );
    }
}
