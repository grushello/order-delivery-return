import type { Product } from "../types/product";
import { apiRequest } from "./api-client";

export interface CreateProductInput {
  name: string;
  description: string;
  price: number;
  sku: string;
  stock: number;
}

export type UpdateProductInput = Partial<CreateProductInput>;

export function getProducts(): Promise<Product[]> {
  return apiRequest<Product[]>("/products");
}

export function createProduct(input: CreateProductInput): Promise<Product> {
  return apiRequest<Product>("/products", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateProduct(
  id: string,
  input: UpdateProductInput,
): Promise<Product> {
  return apiRequest<Product>(`/products/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteProduct(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    `/products/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    },
  );
}
