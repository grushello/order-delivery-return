import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { MercuryModule } from '../dist/mercury/mercury.module.js';
import { ProductsModule } from '../dist/products/products.module.js';
import { Product } from '../dist/products/schemas/product.schema.js';

interface StoredProduct {
  _id: string;
  name: string;
  description: string;
  price: number;
  sku: string;
  stock: number;
  createdAt: Date;
  updatedAt: Date;
}

function createInMemoryProductModel() {
  const records = new Map<string, StoredProduct>();

  class InMemoryProductModel {
    private readonly data: StoredProduct;

    constructor(input: Omit<StoredProduct, '_id' | 'createdAt' | 'updatedAt'>) {
      const now = new Date();
      this.data = {
        _id: randomUUID(),
        name: input.name,
        description: input.description,
        price: input.price,
        sku: input.sku,
        stock: input.stock,
        createdAt: now,
        updatedAt: now,
      };
    }

    async save(): Promise<StoredProduct> {
      for (const existing of records.values()) {
        if (existing.sku === this.data.sku) {
          throw { code: 11000 };
        }
      }
      records.set(this.data._id, { ...this.data });
      return { ...this.data };
    }

    static find() {
      return {
        exec: async () =>
          Array.from(records.values()).map((item) => ({ ...item })),
      };
    }

    static findById(id: string) {
      return {
        exec: async () => {
          const item = records.get(id);
          return item ? { ...item } : null;
        },
      };
    }

    static findByIdAndUpdate(
      id: string,
      update: Partial<StoredProduct>,
    ) {
      return {
        exec: async () => {
          const existing = records.get(id);
          if (!existing) {
            return null;
          }
          const definedUpdates = Object.fromEntries(
            Object.entries(update).filter(([, value]) => value !== undefined),
          );
          const updated: StoredProduct = {
            ...existing,
            ...definedUpdates,
            _id: existing._id,
            updatedAt: new Date(),
          };
          records.set(id, updated);
          return { ...updated };
        },
      };
    }

    static findByIdAndDelete(id: string) {
      return {
        exec: async () => {
          const existing = records.get(id);
          if (!existing) {
            return null;
          }
          records.delete(id);
          return { ...existing };
        },
      };
    }
  }

  return InMemoryProductModel;
}

async function startBddServer() {
  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true }),
      MercuryModule,
      ProductsModule,
    ],
  })
    .overrideProvider(getModelToken(Product.name))
    .useValue(createInMemoryProductModel())
    .compile();

  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const requestedPort = Number(process.env.PORT ?? 0);
  await app.listen(requestedPort, '127.0.0.1');

  const address = app.getHttpServer().address();
  const port =
    typeof address === 'object' && address !== null ? address.port : requestedPort;
  process.stdout.write(`BDD_SERVER_URL=http://127.0.0.1:${port}\n`);

  const shutdown = async () => {
    await app.close();
    process.exit(0);
  };

  process.on('SIGINT', () => {
    void shutdown();
  });
  process.on('SIGTERM', () => {
    void shutdown();
  });
}

void startBddServer();
