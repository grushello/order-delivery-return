import { setWorldConstructor, World } from '@cucumber/cucumber';
import type { EventEnvelope } from 'mercury-composable';

export interface ProductPayload {
  id?: string;
  name: string;
  description: string;
  price: number;
  sku: string;
  stock: number;
}

export class OrderFlowWorld extends World {
  baseUrl = '';
  lastHttpStatus = 0;
  lastJson: unknown = null;
  lastProductId: string | null = null;
  lastOrderId: string | null = null;
  lastMercuryReply: EventEnvelope | null = null;
  createdProductIds: string[] = [];
}

setWorldConstructor(OrderFlowWorld);
