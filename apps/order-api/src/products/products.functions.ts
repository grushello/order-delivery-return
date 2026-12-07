import { Injectable, OnModuleInit } from '@nestjs/common';
import { AppException } from 'mercury-composable';
import { MercuryService } from '../mercury/mercury.service.js';
import {
  extractIdHeaderOrBody,
  isRecord,
  runAsMercury,
} from '../mercury/mercury.utils.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { ProductsService } from './products.service.js';

export const PRODUCT_ROUTES = {
  LIST: 'products.list',
  GET: 'products.get',
  CREATE: 'products.create',
  UPDATE: 'products.update',
  DELETE: 'products.delete',
} as const;

@Injectable()
export class ProductsFunctions implements OnModuleInit {
  constructor(
    private readonly mercuryService: MercuryService,
    private readonly productsService: ProductsService,
  ) {}

  onModuleInit(): void {
    this.registerFunctions();
  }

  registerFunctions(): void {
    this.mercuryService.register(
      PRODUCT_ROUTES.LIST,
      async () => runAsMercury(() => this.productsService.findAll()),
      { instances: 5 },
    );

    this.mercuryService.register(
      PRODUCT_ROUTES.GET,
      async (headers, body) => {
        const id = extractIdHeaderOrBody(headers, body, 'product');
        return runAsMercury(async () => {
          const product = await this.productsService.findOne(id);
          if (!product) {
            throw new AppException(404, 'Product not found');
          }
          return product;
        });
      },
      { instances: 5 },
    );

    this.mercuryService.register(
      PRODUCT_ROUTES.CREATE,
      async (_headers, body) => {
        if (!isRecord(body)) {
          throw new AppException(400, 'Product payload must be an object');
        }
        return runAsMercury(() =>
          this.productsService.create(body as unknown as CreateProductDto),
        );
      },
      { instances: 5 },
    );

    this.mercuryService.register(
      PRODUCT_ROUTES.UPDATE,
      async (headers, body) => {
        const id = extractIdHeaderOrBody(headers, body, 'product');
        const payload = extractUpdatePayload(body);
        return runAsMercury(async () => {
          const product = await this.productsService.update(id, payload);
          if (!product) {
            throw new AppException(404, 'Product not found');
          }
          return product;
        });
      },
      { instances: 5 },
    );

    this.mercuryService.register(
      PRODUCT_ROUTES.DELETE,
      async (headers, body) => {
        const id = extractIdHeaderOrBody(headers, body, 'product');
        return runAsMercury(async () => {
          const deleted = await this.productsService.delete(id);
          if (!deleted) {
            throw new AppException(404, 'Product not found');
          }
          return { message: 'Product deleted successfully' };
        });
      },
      { instances: 5 },
    );
  }
}

function extractUpdatePayload(body: unknown): UpdateProductDto {
  if (!isRecord(body)) {
    throw new AppException(400, 'Update payload must be an object');
  }
  const source = isRecord(body.data) ? body.data : body;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    if (key !== 'id' && value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned as UpdateProductDto;
}
