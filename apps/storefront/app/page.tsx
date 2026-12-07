"use client";

import { useCallback, useEffect, useState } from "react";
import { OrdersPanel } from "./components/OrdersPanel";
import { ProductsPanel } from "./components/ProductsPanel";
import { formatCurrency } from "./lib/api-client";
import {
  createOrder,
  getOrders,
  updateOrderStatus,
} from "./lib/orders-api";
import {
  type CreateProductInput,
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "./lib/products-api";
import type { CreateOrderInput, Order, OrderStatus } from "./types/order";
import type { Product } from "./types/product";

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [productsData, ordersData] = await Promise.all([
        getProducts(),
        getOrders(),
      ]);
      setProducts(productsData);
      setOrders(ordersData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      try {
        const [productsData, ordersData] = await Promise.all([
          getProducts(),
          getOrders(),
        ]);
        if (!cancelled) {
          setProducts(productsData);
          setOrders(ordersData);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Something went wrong",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void initialize();
    return () => {
      cancelled = true;
    };
  }, []);

  async function runAction(
    action: () => Promise<void>,
    successMessage: string,
  ): Promise<boolean> {
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(successMessage);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
      return false;
    }
  }

  async function handleCreateProduct(
    input: CreateProductInput,
  ): Promise<boolean> {
    return runAction(async () => {
      const created = await createProduct(input);
      setProducts((prev) => [...prev, created]);
    }, `Added product ${input.sku}.`);
  }

  async function handleRestockProduct(product: Product, delta: number) {
    setBusyProductId(product.id);
    try {
      await runAction(async () => {
        const updated = await updateProduct(product.id, {
          stock: product.stock + delta,
        });
        setProducts((prev) =>
          prev.map((item) => (item.id === product.id ? updated : item)),
        );
      }, `Restocked ${product.sku} (+${delta} units).`);
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleDeleteProduct(id: string) {
    setBusyProductId(id);
    try {
      await runAction(async () => {
        await deleteProduct(id);
        setProducts((prev) => prev.filter((item) => item.id !== id));
      }, "Deleted product.");
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleCreateOrder(input: CreateOrderInput): Promise<boolean> {
    return runAction(async () => {
      const created = await createOrder(input);
      setOrders((prev) => [created, ...prev]);
      const refreshedProducts = await getProducts();
      setProducts(refreshedProducts);
    }, "Order placed and inventory reserved.");
  }

  async function handleUpdateOrderStatus(
    orderId: string,
    status: OrderStatus,
    returnReason?: string,
  ): Promise<boolean> {
    setBusyOrderId(orderId);
    try {
      return await runAction(async () => {
        const updated = await updateOrderStatus(orderId, {
          status,
          ...(returnReason ? { returnReason } : {}),
        });
        setOrders((prev) =>
          prev.map((item) => (item.id === orderId ? updated : item)),
        );
        if (status === "RETURNED") {
          const refreshedProducts = await getProducts();
          setProducts(refreshedProducts);
        }
      }, `Order updated to ${status}.`);
    } finally {
      setBusyOrderId(null);
    }
  }

  const totalStock = products.reduce(
    (total, product) => total + product.stock,
    0,
  );
  const activeOrdersCount = orders.filter(
    (order) => order.status !== "RETURNED" && order.status !== "DELIVERED",
  ).length;
  const orderRevenue = orders
    .filter((order) => order.status !== "RETURNED")
    .reduce((total, order) => total + order.totalAmount, 0);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">OrderFlow</h1>
            <p className="text-sm text-slate-500">
              Inventory, delivery & return operations
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Refresh
            </button>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
              Store dashboard
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-6 py-10">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {notice}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-4">
          <StatCard
            title="Total products"
            value={loading ? "..." : products.length.toString()}
          />
          <StatCard
            title="Total stock"
            value={loading ? "..." : totalStock.toString()}
          />
          <StatCard
            title="Active orders"
            value={loading ? "..." : activeOrdersCount.toString()}
          />
          <StatCard
            title="Order revenue"
            value={loading ? "..." : formatCurrency(orderRevenue)}
          />
        </div>

        <OrdersPanel
          products={products}
          orders={orders}
          loading={loading}
          busyOrderId={busyOrderId}
          onCreateOrder={handleCreateOrder}
          onUpdateStatus={handleUpdateOrderStatus}
        />

        <ProductsPanel
          products={products}
          loading={loading}
          busyId={busyProductId}
          onCreateProduct={handleCreateProduct}
          onRestockProduct={handleRestockProduct}
          onDeleteProduct={handleDeleteProduct}
        />
      </div>
    </main>
  );
}

function StatCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
