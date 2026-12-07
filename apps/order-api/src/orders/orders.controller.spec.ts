import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { MercuryService } from '../mercury/mercury.service.js';
import { OrdersController } from './orders.controller.js';
import { ORDER_ROUTES } from './orders.functions.js';
import { OrderStatus } from './schemas/order.schema.js';

describe('OrdersController', () => {
  let controller: OrdersController;
  let mercuryRequest: ReturnType<typeof jest.fn<(...args: any[]) => Promise<any>>>;

  beforeEach(async () => {
    mercuryRequest = jest.fn<(...args: any[]) => Promise<any>>();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [
        {
          provide: MercuryService,
          useValue: {
            request: mercuryRequest,
          },
        },
      ],
    }).compile();

    controller = module.get<OrdersController>(OrdersController);
  });

  it('dispatches findAll through orders.list route', async () => {
    mercuryRequest.mockResolvedValue([{ id: 'ord-1' }]);

    const result = await controller.findAll();

    expect(mercuryRequest).toHaveBeenCalledWith(ORDER_ROUTES.LIST);
    expect(result).toEqual([{ id: 'ord-1' }]);
  });

  it('dispatches create through orders.create route', async () => {
    const dto = {
      customerName: 'Alice',
      deliveryAddress: '123 Main St',
      productId: 'prod-1',
      quantity: 2,
    };
    mercuryRequest.mockResolvedValue({ id: 'ord-1', ...dto });

    const result = await controller.create(dto);

    expect(mercuryRequest).toHaveBeenCalledWith(ORDER_ROUTES.CREATE, dto);
    expect(result).toMatchObject({ id: 'ord-1' });
  });

  it('dispatches updateStatus through orders.updateStatus route', async () => {
    mercuryRequest.mockResolvedValue({
      id: 'ord-1',
      status: OrderStatus.SHIPPED,
    });

    const result = await controller.updateStatus('ord-1', {
      status: OrderStatus.SHIPPED,
    });

    expect(mercuryRequest).toHaveBeenCalledWith(
      ORDER_ROUTES.UPDATE_STATUS,
      { status: OrderStatus.SHIPPED },
      { headers: { id: 'ord-1' } },
    );
    expect(result).toMatchObject({ status: OrderStatus.SHIPPED });
  });
});
