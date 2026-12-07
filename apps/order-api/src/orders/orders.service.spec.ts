import { jest } from '@jest/globals';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { MercuryService } from '../mercury/mercury.service.js';
import { PRODUCT_ROUTES } from '../products/products.functions.js';
import { ORDER_ACTIVITY_ROUTE, OrdersService } from './orders.service.js';
import { Order, OrderStatus } from './schemas/order.schema.js';

describe('OrdersService', () => {
  let service: OrdersService;
  let mercuryRequest: ReturnType<typeof jest.fn<(...args: any[]) => Promise<any>>>;
  let mercurySend: ReturnType<typeof jest.fn<(...args: any[]) => Promise<any>>>;
  let mercuryHasRoute: ReturnType<typeof jest.fn<(route: string) => boolean>>;
  let savedOrderDoc: Record<string, any>;
  let mockModel: any;

  beforeEach(async () => {
    mercuryRequest = jest.fn<(...args: any[]) => Promise<any>>();
    mercurySend = jest.fn<(...args: any[]) => Promise<any>>().mockResolvedValue({});
    mercuryHasRoute = jest.fn<(route: string) => boolean>().mockReturnValue(true);

    savedOrderDoc = {
      _id: 'ord-1',
      orderNumber: 'ORD-20261207-AABBCC',
      customerName: 'Alice',
      deliveryAddress: '123 Main St',
      productId: 'prod-1',
      productName: 'Keyboard',
      productSku: 'KB-1',
      quantity: 2,
      unitPrice: 50,
      totalAmount: 100,
      status: OrderStatus.PLACED,
      createdAt: new Date('2026-12-07T10:00:00Z'),
      updatedAt: new Date('2026-12-07T10:00:00Z'),
    };

    mockModel = jest.fn().mockImplementation((input: Record<string, any>) => ({
      ...input,
      _id: 'ord-1',
      createdAt: savedOrderDoc.createdAt,
      updatedAt: savedOrderDoc.updatedAt,
      save: jest.fn<() => Promise<any>>().mockResolvedValue({
        ...input,
        _id: 'ord-1',
        createdAt: savedOrderDoc.createdAt,
        updatedAt: savedOrderDoc.updatedAt,
      }),
    }));
    mockModel.find = jest
      .fn()
      .mockReturnValue({ exec: jest.fn<() => Promise<any[]>>().mockResolvedValue([]) });
    mockModel.findById = jest
      .fn()
      .mockReturnValue({ exec: jest.fn<() => Promise<any>>().mockResolvedValue(null) });
    mockModel.findByIdAndUpdate = jest
      .fn()
      .mockReturnValue({ exec: jest.fn<() => Promise<any>>().mockResolvedValue(null) });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: getModelToken(Order.name), useValue: mockModel },
        {
          provide: MercuryService,
          useValue: {
            request: mercuryRequest,
            send: mercurySend,
            hasRoute: mercuryHasRoute,
          },
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  it('creates an order, decrements stock via Mercury, and emits activity event', async () => {
    mercuryRequest
      .mockResolvedValueOnce({
        id: 'prod-1',
        name: 'Keyboard',
        sku: 'KB-1',
        price: 50,
        stock: 10,
      })
      .mockResolvedValueOnce({
        id: 'prod-1',
        stock: 8,
      });

    const result = await service.create({
      customerName: 'Alice',
      deliveryAddress: '123 Main St',
      productId: 'prod-1',
      quantity: 2,
    });

    expect(mercuryRequest).toHaveBeenNthCalledWith(1, PRODUCT_ROUTES.GET, undefined, {
      headers: { id: 'prod-1' },
    });
    expect(mercuryRequest).toHaveBeenNthCalledWith(
      2,
      PRODUCT_ROUTES.UPDATE,
      { stock: 8 },
      { headers: { id: 'prod-1' } },
    );
    expect(mercurySend).toHaveBeenCalledWith(
      ORDER_ACTIVITY_ROUTE,
      expect.objectContaining({
        eventType: 'ORDER_PLACED',
        orderId: 'ord-1',
        status: OrderStatus.PLACED,
      }),
    );
    expect(result).toMatchObject({
      id: 'ord-1',
      productSku: 'KB-1',
      quantity: 2,
      totalAmount: 100,
      status: OrderStatus.PLACED,
    });
  });

  it('rejects order creation with ConflictException when stock is insufficient', async () => {
    mercuryRequest.mockResolvedValueOnce({
      id: 'prod-1',
      name: 'Keyboard',
      sku: 'KB-1',
      price: 50,
      stock: 1,
    });

    await expect(
      service.create({
        customerName: 'Alice',
        deliveryAddress: '123 Main St',
        productId: 'prod-1',
        quantity: 3,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(mercuryRequest).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid status transition from PLACED directly to RETURNED', async () => {
    mockModel.findById.mockReturnValue({
      exec: jest.fn<() => Promise<any>>().mockResolvedValue(savedOrderDoc),
    });

    await expect(
      service.updateStatus('ord-1', { status: OrderStatus.RETURNED }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('requires returnReason when transitioning to RETURN_REQUESTED', async () => {
    mockModel.findById.mockReturnValue({
      exec: jest.fn<() => Promise<any>>().mockResolvedValue({
        ...savedOrderDoc,
        status: OrderStatus.DELIVERED,
      }),
    });

    await expect(
      service.updateStatus('ord-1', { status: OrderStatus.RETURN_REQUESTED }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('restocks product via Mercury when order transitions to RETURNED', async () => {
    mockModel.findById.mockReturnValue({
      exec: jest.fn<() => Promise<any>>().mockResolvedValue({
        ...savedOrderDoc,
        status: OrderStatus.RETURN_REQUESTED,
        returnReason: 'Damaged box',
      }),
    });
    mockModel.findByIdAndUpdate.mockReturnValue({
      exec: jest.fn<() => Promise<any>>().mockResolvedValue({
        ...savedOrderDoc,
        status: OrderStatus.RETURNED,
        returnReason: 'Damaged box',
      }),
    });
    mercuryRequest
      .mockResolvedValueOnce({ id: 'prod-1', stock: 8 })
      .mockResolvedValueOnce({ id: 'prod-1', stock: 10 });

    const updated = await service.updateStatus('ord-1', {
      status: OrderStatus.RETURNED,
    });

    expect(updated.status).toBe(OrderStatus.RETURNED);
    expect(mercuryRequest).toHaveBeenCalledWith(
      PRODUCT_ROUTES.UPDATE,
      { stock: 10 },
      { headers: { id: 'prod-1' } },
    );
  });
});
