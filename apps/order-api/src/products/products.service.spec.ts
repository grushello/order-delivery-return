import { jest } from '@jest/globals';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service.js';
import { Product } from './schemas/product.schema.js';

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(async () => {
    const mockModel = {
      find: jest
        .fn()
        .mockReturnValue({
          exec: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
        }),
      findById: jest
        .fn()
        .mockReturnValue({
          exec: jest.fn<() => Promise<unknown>>().mockResolvedValue(null),
        }),
      findByIdAndUpdate: jest
        .fn()
        .mockReturnValue({
          exec: jest.fn<() => Promise<unknown>>().mockResolvedValue(null),
        }),
      findByIdAndDelete: jest
        .fn()
        .mockReturnValue({
          exec: jest.fn<() => Promise<unknown>>().mockResolvedValue(null),
        }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: getModelToken(Product.name),
          useValue: mockModel,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('returns empty list when no products exist', async () => {
    await expect(service.findAll()).resolves.toEqual([]);
  });
});
