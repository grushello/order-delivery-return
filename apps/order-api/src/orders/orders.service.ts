import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomBytes } from 'node:crypto';
import { MercuryService } from '../mercury/mercury.service.js';
import { isCastError } from '../mercury/mercury.utils.js';
import { ProductResponseDto } from '../products/dto/product-response.dto.js';
import { PRODUCT_ROUTES } from '../products/products.functions.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderResponseDto } from './dto/order-response.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { Order, OrderStatus } from './schemas/order.schema.js';

export const ORDER_ACTIVITY_ROUTE = 'orders.activity';

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PLACED]: [OrderStatus.SHIPPED],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [OrderStatus.RETURN_REQUESTED],
  [OrderStatus.RETURN_REQUESTED]: [OrderStatus.RETURNED],
  [OrderStatus.RETURNED]: [],
};

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
    private readonly mercuryService: MercuryService,
  ) {}

  private toResponseDto(order: any): OrderResponseDto {
    return {
      id: order._id.toString(),
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      deliveryAddress: order.deliveryAddress,
      productId: order.productId,
      productName: order.productName,
      productSku: order.productSku,
      quantity: order.quantity,
      unitPrice: order.unitPrice,
      totalAmount: order.totalAmount,
      status: order.status,
      ...(order.returnReason ? { returnReason: order.returnReason } : {}),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  async findAll(): Promise<OrderResponseDto[]> {
    const orders = await this.orderModel.find().exec();
    return orders
      .map((order) => this.toResponseDto(order))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }

  async findOne(id: string): Promise<OrderResponseDto | null> {
    try {
      const order = await this.orderModel.findById(id).exec();
      return order ? this.toResponseDto(order) : null;
    } catch (error) {
      if (isCastError(error)) {
        return null;
      }
      throw error;
    }
  }

  async create(createOrderDto: CreateOrderDto): Promise<OrderResponseDto> {
    const product = await this.mercuryService.request<ProductResponseDto>(
      PRODUCT_ROUTES.GET,
      undefined,
      { headers: { id: createOrderDto.productId } },
    );

    if (product.stock < createOrderDto.quantity) {
      throw new ConflictException(
        `Insufficient stock for SKU ${product.sku}: requested ${createOrderDto.quantity}, available ${product.stock}`,
      );
    }

    const updatedStock = product.stock - createOrderDto.quantity;
    await this.mercuryService.request<ProductResponseDto>(
      PRODUCT_ROUTES.UPDATE,
      { stock: updatedStock },
      { headers: { id: product.id } },
    );

    const totalAmount = Number(
      (product.price * createOrderDto.quantity).toFixed(2),
    );

    try {
      const createdOrder = new this.orderModel({
        orderNumber: generateOrderNumber(),
        customerName: createOrderDto.customerName,
        deliveryAddress: createOrderDto.deliveryAddress,
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        quantity: createOrderDto.quantity,
        unitPrice: product.price,
        totalAmount,
        status: OrderStatus.PLACED,
      });

      const savedOrder = await createdOrder.save();
      const response = this.toResponseDto(savedOrder);

      await this.emitActivity('ORDER_PLACED', response);
      return response;
    } catch (error) {
      // Compensate reserved stock if persisting the order fails
      await this.mercuryService
        .request(
          PRODUCT_ROUTES.UPDATE,
          { stock: product.stock },
          { headers: { id: product.id } },
        )
        .catch(() => undefined);
      throw error;
    }
  }

  async updateStatus(
    id: string,
    dto: UpdateOrderStatusDto,
  ): Promise<OrderResponseDto> {
    const existing = await this.findOne(id);
    if (!existing) {
      throw new NotFoundException('Order not found');
    }

    const allowedNext = ALLOWED_TRANSITIONS[existing.status] ?? [];
    if (!allowedNext.includes(dto.status)) {
      throw new BadRequestException(
        `Cannot transition order from ${existing.status} to ${dto.status}`,
      );
    }

    if (dto.status === OrderStatus.RETURN_REQUESTED && !dto.returnReason?.trim()) {
      throw new BadRequestException(
        'Return reason is required when requesting a return',
      );
    }

    const updatePayload: Record<string, unknown> = { status: dto.status };
    if (dto.returnReason?.trim()) {
      updatePayload.returnReason = dto.returnReason.trim();
    }

    const updated = await this.orderModel
      .findByIdAndUpdate(id, updatePayload, {
        new: true,
        runValidators: true,
      })
      .exec();

    if (!updated) {
      throw new NotFoundException('Order not found');
    }

    if (dto.status === OrderStatus.RETURNED) {
      await this.restockProduct(existing.productId, existing.quantity);
    }

    const response = this.toResponseDto(updated);
    await this.emitActivity(`ORDER_${dto.status}`, response);
    return response;
  }

  private async restockProduct(
    productId: string,
    quantity: number,
  ): Promise<void> {
    try {
      const product = await this.mercuryService.request<ProductResponseDto>(
        PRODUCT_ROUTES.GET,
        undefined,
        { headers: { id: productId } },
      );
      await this.mercuryService.request(
        PRODUCT_ROUTES.UPDATE,
        { stock: product.stock + quantity },
        { headers: { id: productId } },
      );
    } catch {
      // Product may have been removed after order placement; return still completes
    }
  }

  private async emitActivity(
    eventType: string,
    order: OrderResponseDto,
  ): Promise<void> {
    if (!this.mercuryService.hasRoute(ORDER_ACTIVITY_ROUTE)) {
      return;
    }
    await this.mercuryService.send(ORDER_ACTIVITY_ROUTE, {
      eventType,
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      timestamp: new Date().toISOString(),
    });
  }
}

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}
