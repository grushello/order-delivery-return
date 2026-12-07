import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { MercuryModule } from '../dist/mercury/mercury.module.js';
import { OrdersModule } from '../dist/orders/orders.module.js';
import { Order } from '../dist/orders/schemas/order.schema.js';
import { ProductsModule } from '../dist/products/products.module.js';
import { Product } from '../dist/products/schemas/product.schema.js';

interface BaseRecord {
  _id: string;
  createdAt: Date;
  updatedAt: Date;
}

function createInMemoryModel<T extends Record<string, any>>(uniqueKey?: keyof T) {
  const records = new Map<string, T & BaseRecord>();

  class InMemoryModel {
    private readonly data: T & BaseRecord;

    constructor(input: T) {
      const now = new Date();
      this.data = {
        ...input,
        _id: randomUUID(),
        createdAt: now,
        updatedAt: now,
      };
    }

    async save(): Promise<T & BaseRecord> {
      if (uniqueKey) {
        for (const existing of records.values()) {
          if (existing[uniqueKey] === this.data[uniqueKey]) {
            throw { code: 11000 };
          }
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

    static findByIdAndUpdate(id: string, update: Partial<T>) {
      return {
        exec: async () => {
          const existing = records.get(id);
          if (!existing) {
            return null;
          }
          const definedUpdates = Object.fromEntries(
            Object.entries(update).filter(([, value]) => value !== undefined),
          );
          const updated: T & BaseRecord = {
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

  return InMemoryModel;
}

async function startBddServer() {
  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true }),
      MercuryModule,
      ProductsModule,
      OrdersModule,
    ],
  })
    .overrideProvider(getModelToken(Product.name))
    .useValue(createInMemoryModel('sku'))
    .overrideProvider(getModelToken(Order.name))
    .useValue(createInMemoryModel('orderNumber'))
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
