"use client";

import { type FormEvent, useState } from "react";
import { formatCurrency } from "../lib/api-client";
import type { CreateProductInput } from "../lib/products-api";
import type { Product } from "../types/product";

interface ProductsPanelProps {
  products: Product[];
  loading: boolean;
  busyId: string | null;
  onCreateProduct: (input: CreateProductInput) => Promise<boolean>;
  onRestockProduct: (product: Product, delta: number) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
}

export function ProductsPanel({
  products,
  loading,
  busyId,
  onCreateProduct,
  onRestockProduct,
  onDeleteProduct,
}: ProductsPanelProps) {
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("29.99");
  const [stock, setStock] = useState("10");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const ok = await onCreateProduct({
        name: name.trim(),
        sku: sku.trim(),
        price: Number(price),
        stock: Number.parseInt(stock, 10),
        description: description.trim(),
      });
      if (ok) {
        setName("");
        setSku("");
        setPrice("29.99");
        setStock("10");
        setDescription("");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold">Add Product</h3>
        <p className="mt-1 text-sm text-slate-500">
          Creates inventory via POST /products (Mercury route: products.create).
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="product-name" className="block text-xs font-medium text-slate-600">
              Name
            </label>
            <input
              id="product-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Wireless Mouse"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="product-sku" className="block text-xs font-medium text-slate-600">
              SKU
            </label>
            <input
              id="product-sku"
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="MOUSE-01"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="product-price" className="block text-xs font-medium text-slate-600">
              Price (EUR)
            </label>
            <input
              id="product-price"
              type="number"
              min="0"
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="product-stock" className="block text-xs font-medium text-slate-600">
              Initial Stock
            </label>
            <input
              id="product-stock"
              type="number"
              min="0"
              step="1"
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="product-description" className="block text-xs font-medium text-slate-600">
              Description
            </label>
            <input
              id="product-description"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ergonomic wireless optical mouse"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? "Adding..." : "Add product"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="font-semibold">Product inventory</h3>
        </div>

        {loading ? (
          <p className="p-8 text-center text-slate-500">Loading products...</p>
        ) : products.length === 0 ? (
          <p className="p-8 text-center text-slate-500">
            No products found. Add your first product above.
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
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {products.map((product) => {
                  const isBusy = busyId === product.id;
                  return (
                    <tr key={product.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <p className="font-medium">{product.name}</p>
                        <p className="mt-1 text-slate-500">{product.description}</p>
                      </td>

                      <td className="px-6 py-4 font-mono text-xs text-slate-600">
                        {product.sku}
                      </td>

                      <td className="px-6 py-4 font-medium">
                        {formatCurrency(product.price)}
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

                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onRestockProduct(product, 5)}
                            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            +5 stock
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onDeleteProduct(product.id)}
                            className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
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
