import { HttpException, Injectable, OnModuleInit } from '@nestjs/common';
import { AppException } from 'mercury-composable';
import { MercuryService } from '../mercury/mercury.service.js';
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
      async () => this.run(() => this.productsService.findAll()),
      { instances: 5 },
    );

    this.mercuryService.register(
      PRODUCT_ROUTES.GET,
      async (headers, body) => {
        const id = extractId(headers, body);
        return this.run(async () => {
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
        return this.run(() =>
          this.productsService.create(body as unknown as CreateProductDto),
        );
      },
      { instances: 5 },
    );

    this.mercuryService.register(
      PRODUCT_ROUTES.UPDATE,
      async (headers, body) => {
        const id = extractId(headers, body);
        const payload = extractUpdatePayload(body);
        return this.run(async () => {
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
        const id = extractId(headers, body);
        return this.run(async () => {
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

  private async run<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof AppException) {
        throw error;
      }
      if (error instanceof HttpException) {
        throw new AppException(error.getStatus(), error.message);
      }
      throw error;
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractId(
  headers: Record<string, string>,
  body: unknown,
): string {
  const fromHeader = headers.id?.trim();
  if (fromHeader) {
    return fromHeader;
  }
  if (isRecord(body) && typeof body.id === 'string' && body.id.trim()) {
    return body.id.trim();
  }
  throw new AppException(400, 'Missing product id');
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
