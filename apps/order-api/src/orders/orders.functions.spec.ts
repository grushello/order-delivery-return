import { jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { MercuryService } from '../mercury/mercury.service.js';
import { ORDER_ROUTES, OrdersFunctions } from './orders.functions.js';
import { OrdersService } from './orders.service.js';
import { OrderStatus } from './schemas/order.schema.js';

describe('OrdersFunctions', () => {
  let mercury: MercuryService;
  let mockOrdersService: {
    findAll: ReturnType<typeof jest.fn<() => Promise<any[]>>>;
    findOne: ReturnType<typeof jest.fn<(id: string) => Promise<any>>>;
    create: ReturnType<typeof jest.fn<(dto: any) => Promise<any>>>;
    updateStatus: ReturnType<typeof jest.fn<(id: string, dto: any) => Promise<any>>>;
  };
  let ordersFunctions: OrdersFunctions;

  beforeEach(() => {
    mercury = new MercuryService();
    mockOrdersService = {
      findAll: jest.fn<() => Promise<any[]>>().mockResolvedValue([]),
      findOne: jest.fn<(id: string) => Promise<any>>().mockResolvedValue(null),
      create: jest.fn<(dto: any) => Promise<any>>(),
      updateStatus: jest.fn<(id: string, dto: any) => Promise<any>>(),
    };
    ordersFunctions = new OrdersFunctions(
      mercury,
      mockOrdersService as unknown as OrdersService,
    );
    ordersFunctions.onModuleInit();
  });

  afterEach(() => {
    mercury.onModuleDestroy();
  });

  it('registers public order routes and private activity route', () => {
    const routes = mercury.routes();
    expect(routes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ route: ORDER_ROUTES.LIST, isPrivate: false }),
        expect.objectContaining({ route: ORDER_ROUTES.GET, isPrivate: false }),
        expect.objectContaining({ route: ORDER_ROUTES.CREATE, isPrivate: false }),
        expect.objectContaining({
          route: ORDER_ROUTES.UPDATE_STATUS,
          isPrivate: false,
        }),
        expect.objectContaining({ route: ORDER_ROUTES.ACTIVITY, isPrivate: true }),
      ]),
    );
  });

  it('maps Nest HttpException from OrdersService into HttpException via Mercury', async () => {
    mockOrdersService.updateStatus.mockRejectedValue(
      new NotFoundException('Order not found'),
    );

    await expect(
      mercury.request(
        ORDER_ROUTES.UPDATE_STATUS,
        { status: OrderStatus.SHIPPED },
        { headers: { id: 'missing-id' } },
      ),
    ).rejects.toMatchObject({
      status: 404,
      message: 'Order not found',
    });
  });

  it('records async order activity events sent through PostOffice', async () => {
    await mercury.send(ORDER_ROUTES.ACTIVITY, {
      eventType: 'ORDER_PLACED',
      orderId: 'ord-1',
      orderNumber: 'ORD-1',
      status: OrderStatus.PLACED,
      timestamp: '2026-12-07T20:00:00.000Z',
    });

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(ordersFunctions.getRecentEvents()).toHaveLength(1);
    expect(ordersFunctions.getRecentEvents()[0]).toMatchObject({
      eventType: 'ORDER_PLACED',
      orderId: 'ord-1',
    });
  });
});
