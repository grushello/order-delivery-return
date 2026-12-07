"use client";

import { useEffect, useState } from "react";
import { getProducts } from "./lib/products-api";
import type { Product } from "./types/product";

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProducts() {
      try {
        const data = await getProducts();
        setProducts(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadProducts();
  }, []);

  const totalStock = products.reduce(
    (total, product) => total + product.stock,
    0,
  );

  const inventoryValue = products.reduce(
    (total, product) => total + product.price * product.stock,
    0,
  );

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              OrderFlow
            </h1>
            <p className="text-sm text-slate-500">
              Inventory management
            </p>
          </div>

          <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
            Store dashboard
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <h2 className="text-3xl font-bold">Products</h2>
          <p className="mt-2 text-slate-500">
            Manage and monitor your inventory.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            Could not load products: {error}
          </div>
        )}

        <div className="mb-8 grid gap-5 sm:grid-cols-3">
          <StatCard
            title="Total products"
            value={loading ? "..." : products.length.toString()}
          />
          <StatCard
            title="Total stock"
            value={loading ? "..." : totalStock.toString()}
          />
          <StatCard
            title="Inventory value"
            value={
              loading
                ? "..."
                : new Intl.NumberFormat("en-IE", {
                    style: "currency",
                    currency: "EUR",
                  }).format(inventoryValue)
            }
          />
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-4">
            <h3 className="font-semibold">Product inventory</h3>
          </div>

          {loading ? (
            <p className="p-8 text-center text-slate-500">
              Loading products...
            </p>
          ) : error ? (
            <p className="p-8 text-center text-slate-500">
              Products are unavailable.
            </p>
          ) : products.length === 0 ? (
            <p className="p-8 text-center text-slate-500">
              No products found. Add your first product soon.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-medium">Product</th>
                    <th className="px-6 py-4 font-medium">SKU</th>
                    <th className="px-6 py-4 font-medium">Price</th>
                    <th className="px-6 py-4 font-medium">Stock</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <p className="font-medium">{product.name}</p>
                        <p className="mt-1 text-slate-500">
                          {product.description}
                        </p>
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {product.sku}
                      </td>

                      <td className="px-6 py-4 font-medium">
                        {new Intl.NumberFormat("en-IE", {
                          style: "currency",
                          currency: "EUR",
                        }).format(product.price)}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            product.stock === 0
                              ? "bg-red-100 text-red-700"
                              : product.stock < 10
                                ? "bg-amber-100 text-amber-700"
                                : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {product.stock} units
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
