"use client";

import { type FormEvent, useState } from "react";
import { formatCurrency } from "../lib/api-client";
import type { CreateOrderInput, Order, OrderStatus } from "../types/order";
import type { Product } from "../types/product";

interface OrdersPanelProps {
  products: Product[];
  orders: Order[];
  loading: boolean;
  busyOrderId: string | null;
  onCreateOrder: (input: CreateOrderInput) => Promise<boolean>;
  onUpdateStatus: (
    orderId: string,
    status: OrderStatus,
    returnReason?: string,
  ) => Promise<boolean>;
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  PLACED: "bg-sky-100 text-sky-700",
  SHIPPED: "bg-indigo-100 text-indigo-700",
  DELIVERED: "bg-emerald-100 text-emerald-700",
  RETURN_REQUESTED: "bg-amber-100 text-amber-800",
  RETURNED: "bg-slate-200 text-slate-700",
};

export function OrdersPanel({
  products,
  orders,
  loading,
  busyOrderId,
  onCreateOrder,
  onUpdateStatus,
}: OrdersPanelProps) {
  const [selectedProductId, setSelectedProductId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [submitting, setSubmitting] = useState(false);

  const [returnTargetId, setReturnTargetId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState("");

  const availableProducts = products.filter((product) => product.stock > 0);
  const activeProductId =
    selectedProductId && availableProducts.some((p) => p.id === selectedProductId)
      ? selectedProductId
      : (availableProducts[0]?.id ?? "");

  async function handleOrderSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeProductId) {
      return;
    }

    setSubmitting(true);
    try {
      const ok = await onCreateOrder({
        productId: activeProductId,
        customerName: customerName.trim(),
        deliveryAddress: deliveryAddress.trim(),
        quantity: Number.parseInt(quantity, 10),
      });
      if (ok) {
        setCustomerName("");
        setDeliveryAddress("");
        setQuantity("1");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReturnSubmit(orderId: string) {
    if (!returnReason.trim()) {
      return;
    }
    const ok = await onUpdateStatus(
      orderId,
      "RETURN_REQUESTED",
      returnReason.trim(),
    );
    if (ok) {
      setReturnTargetId(null);
      setReturnReason("");
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold">Place Order</h3>
        <p className="mt-1 text-sm text-slate-500">
          Creates an order via POST /orders and reserves stock through Mercury routes.
        </p>

        <form
          onSubmit={(e) => void handleOrderSubmit(e)}
          className="mt-4 grid gap-4 sm:grid-cols-2"
        >
          <div>
            <label htmlFor="order-product" className="block text-xs font-medium text-slate-600">
              Product
            </label>
            <select
              id="order-product"
              required
              disabled={availableProducts.length === 0}
              value={activeProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none disabled:bg-slate-100"
            >
              {availableProducts.length === 0 ? (
                <option value="">No in-stock products available</option>
              ) : (
                availableProducts.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} ({product.sku}) — {product.stock} left —{" "}
                    {formatCurrency(product.price)}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="order-quantity" className="block text-xs font-medium text-slate-600">
              Quantity
            </label>
            <input
              id="order-quantity"
              type="number"
              min="1"
              step="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="order-customer" className="block text-xs font-medium text-slate-600">
              Customer Name
            </label>
            <input
              id="order-customer"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Jane Doe"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="order-address" className="block text-xs font-medium text-slate-600">
              Delivery Address
            </label>
            <input
              id="order-address"
              required
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="42 River St, Dublin"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitting || availableProducts.length === 0}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-600 disabled:opacity-50"
            >
              {submitting ? "Placing order..." : "Place order"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="font-semibold">Orders, Delivery & Returns</h3>
        </div>

        {loading ? (
          <p className="p-8 text-center text-slate-500">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="p-8 text-center text-slate-500">
            No orders placed yet. Place an order above to test delivery and return transitions.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-medium">Order</th>
                  <th className="px-6 py-4 font-medium">Customer & Delivery</th>
                  <th className="px-6 py-4 font-medium">Item</th>
                  <th className="px-6 py-4 font-medium">Total</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium text-right">Workflow</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => {
                  const isBusy = busyOrderId === order.id;
                  const isRequestingReturn = returnTargetId === order.id;
                  return (
                    <tr key={order.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-mono text-xs font-medium text-slate-700">
                        {order.orderNumber}
                      </td>

                      <td className="px-6 py-4">
                        <p className="font-medium">{order.customerName}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {order.deliveryAddress}
                        </p>
                      </td>

                      <td className="px-6 py-4">
                        <p className="font-medium">
                          {order.productName} × {order.quantity}
                        </p>
                        <p className="mt-1 font-mono text-xs text-slate-500">
                          {order.productSku}
                        </p>
                      </td>

                      <td className="px-6 py-4 font-medium">
                        {formatCurrency(order.totalAmount)}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_BADGE[order.status]}`}
                        >
                          {order.status}
                        </span>
                        {order.returnReason && (
                          <p className="mt-1 text-xs text-slate-500">
                            Reason: {order.returnReason}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4 text-right">
                        {order.status === "PLACED" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onUpdateStatus(order.id, "SHIPPED")}
                            className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                          >
                            Mark shipped
                          </button>
                        )}

                        {order.status === "SHIPPED" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onUpdateStatus(order.id, "DELIVERED")}
                            className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                          >
                            Mark delivered
                          </button>
                        )}

                        {order.status === "DELIVERED" && !isRequestingReturn && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setReturnTargetId(order.id);
                              setReturnReason("");
                            }}
                            className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                          >
                            Request return
                          </button>
                        )}

                        {order.status === "DELIVERED" && isRequestingReturn && (
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <input
                              type="text"
                              value={returnReason}
                              onChange={(e) => setReturnReason(e.target.value)}
                              placeholder="Return reason..."
                              className="w-40 rounded-md border border-slate-300 px-2.5 py-1 text-xs focus:border-slate-900 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={isBusy || !returnReason.trim()}
                              onClick={() => void handleReturnSubmit(order.id)}
                              className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-500 disabled:opacity-50"
                            >
                              Submit
                            </button>
                            <button
                              type="button"
                              onClick={() => setReturnTargetId(null)}
                              className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
                            >
                              Cancel
                            </button>
                          </div>
                        )}

                        {order.status === "RETURN_REQUESTED" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onUpdateStatus(order.id, "RETURNED")}
                            className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                          >
                            Complete return & restock
                          </button>
                        )}

                        {order.status === "RETURNED" && (
                          <span className="text-xs text-slate-400">
                            Restocked
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
