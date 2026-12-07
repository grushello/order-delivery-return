import type {
  CreateOrderInput,
  Order,
  UpdateOrderStatusInput,
} from "../types/order";
import { apiRequest } from "./api-client";

export function getOrders(): Promise<Order[]> {
  return apiRequest<Order[]>("/orders");
}

export function createOrder(input: CreateOrderInput): Promise<Order> {
  return apiRequest<Order>("/orders", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateOrderStatus(
  id: string,
  input: UpdateOrderStatusInput,
): Promise<Order> {
  return apiRequest<Order>(`/orders/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
