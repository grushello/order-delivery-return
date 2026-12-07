import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { MercuryService } from '../mercury/mercury.service.js';
import { ProductsController } from './products.controller.js';
import { PRODUCT_ROUTES } from './products.functions.js';

describe('ProductsController', () => {
  let controller: ProductsController;
  let mercuryRequest: ReturnType<typeof jest.fn<(...args: any[]) => Promise<any>>>;

  beforeEach(async () => {
    mercuryRequest = jest.fn<(...args: any[]) => Promise<any>>();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        {
          provide: MercuryService,
          useValue: {
            request: mercuryRequest,
          },
        },
      ],
    }).compile();

    controller = module.get<ProductsController>(ProductsController);
  });

  it('dispatches findAll through Mercury products.list route', async () => {
    mercuryRequest.mockResolvedValue([{ id: '1', name: 'Widget' }]);

    const result = await controller.findAll();

    expect(mercuryRequest).toHaveBeenCalledWith(PRODUCT_ROUTES.LIST);
    expect(result).toEqual([{ id: '1', name: 'Widget' }]);
  });

  it('dispatches create through Mercury products.create route', async () => {
    const dto = {
      name: 'Keyboard',
      description: 'Mechanical keyboard',
      price: 99,
      sku: 'KB-01',
      stock: 10,
    };
    mercuryRequest.mockResolvedValue({ id: '1', ...dto });

    const result = await controller.create(dto);

    expect(mercuryRequest).toHaveBeenCalledWith(PRODUCT_ROUTES.CREATE, dto);
    expect(result).toMatchObject({ id: '1', sku: 'KB-01' });
  });
});
