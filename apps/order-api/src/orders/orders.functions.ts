import { Injectable, OnModuleInit } from '@nestjs/common';
import { AppException } from 'mercury-composable';
import { MercuryService } from '../mercury/mercury.service.js';
import {
  extractIdHeaderOrBody,
  isRecord,
  runAsMercury,
} from '../mercury/mercury.utils.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { ORDER_ACTIVITY_ROUTE, OrdersService } from './orders.service.js';

export const ORDER_ROUTES = {
  LIST: 'orders.list',
  GET: 'orders.get',
  CREATE: 'orders.create',
  UPDATE_STATUS: 'orders.update_status',
  ACTIVITY: ORDER_ACTIVITY_ROUTE,
} as const;

export interface OrderActivityEvent {
  eventType: string;
  orderId: string;
  orderNumber: string;
  status: string;
  timestamp: string;
}

@Injectable()
export class OrdersFunctions implements OnModuleInit {
  private readonly recentEvents: OrderActivityEvent[] = [];

  constructor(
    private readonly mercuryService: MercuryService,
    private readonly ordersService: OrdersService,
  ) {}

  onModuleInit(): void {
    this.registerFunctions();
  }

  getRecentEvents(): OrderActivityEvent[] {
    return [...this.recentEvents];
  }

  registerFunctions(): void {
    this.mercuryService.register(
      ORDER_ROUTES.LIST,
      async () => runAsMercury(() => this.ordersService.findAll()),
      { instances: 5 },
    );

    this.mercuryService.register(
      ORDER_ROUTES.GET,
      async (headers, body) => {
        const id = extractIdHeaderOrBody(headers, body, 'order');
        return runAsMercury(async () => {
          const order = await this.ordersService.findOne(id);
          if (!order) {
            throw new AppException(404, 'Order not found');
          }
          return order;
        });
      },
      { instances: 5 },
    );

    this.mercuryService.register(
      ORDER_ROUTES.CREATE,
      async (_headers, body) => {
        if (!isRecord(body)) {
          throw new AppException(400, 'Order payload must be an object');
        }
        return runAsMercury(() =>
          this.ordersService.create(body as unknown as CreateOrderDto),
        );
      },
      { instances: 5 },
    );

    this.mercuryService.register(
      ORDER_ROUTES.UPDATE_STATUS,
      async (headers, body) => {
        const id = extractIdHeaderOrBody(headers, body, 'order');
        if (!isRecord(body)) {
          throw new AppException(400, 'Order status payload must be an object');
        }
        return runAsMercury(() =>
          this.ordersService.updateStatus(
            id,
            body as unknown as UpdateOrderStatusDto,
          ),
        );
      },
      { instances: 5 },
    );

    this.mercuryService.register(
      ORDER_ROUTES.ACTIVITY,
      async (_headers, body) => {
        if (isRecord(body)) {
          this.recentEvents.unshift(body as unknown as OrderActivityEvent);
          if (this.recentEvents.length > 50) {
            this.recentEvents.pop();
          }
        }
        return { recorded: true };
      },
      { instances: 2, isPrivate: true },
    );
  }
}
