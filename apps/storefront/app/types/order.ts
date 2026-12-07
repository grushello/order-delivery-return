export type OrderStatus =
  | "PLACED"
  | "SHIPPED"
  | "DELIVERED"
  | "RETURN_REQUESTED"
  | "RETURNED";

export interface Order {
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
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderInput {
  customerName: string;
  deliveryAddress: string;
  productId: string;
  quantity: number;
}

export interface UpdateOrderStatusInput {
  status: OrderStatus;
  returnReason?: string;
}
