import { OrderStatus } from '../schemas/order.schema.js';

export class OrderResponseDto {
  id: string;
  orderNumber: string;
  customerName: string;
  deliveryAddress: string;
  productId: string;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: OrderStatus;
  returnReason?: string;
  createdAt: Date;
  updatedAt: Date;
}
