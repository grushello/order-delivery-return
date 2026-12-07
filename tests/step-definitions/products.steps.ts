import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { OrderFlowWorld, ProductPayload } from '../support/world.js';

function parseProductRow(table: DataTable): ProductPayload {
  const [row] = table.hashes();
  assert.ok(row, 'Expected a product row in DataTable');
  return {
    name: row.name,
    description: row.description,
    price: Number(row.price),
    sku: row.sku,
    stock: Number(row.stock),
  };
}

async function createProductRequest(
  world: OrderFlowWorld,
  payload: ProductPayload,
): Promise<void> {
  const response = await fetch(`${world.baseUrl}/products`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  world.lastHttpStatus = response.status;
  world.lastJson = (await response.json()) as unknown;

  if (
    response.ok &&
    typeof world.lastJson === 'object' &&
    world.lastJson !== null &&
    'id' in world.lastJson &&
    typeof world.lastJson.id === 'string'
  ) {
    world.lastProductId = world.lastJson.id;
    world.createdProductIds.push(world.lastJson.id);
  }
}

Given('a product exists with:', async function (this: OrderFlowWorld, table: DataTable) {
  await createProductRequest(this, parseProductRow(table));
  assert.equal(this.lastHttpStatus, 201);
});

When('I create a product with:', async function (this: OrderFlowWorld, table: DataTable) {
  await createProductRequest(this, parseProductRow(table));
});

When('I list all products', async function (this: OrderFlowWorld) {
  const response = await fetch(`${this.baseUrl}/products`);
  this.lastHttpStatus = response.status;
  this.lastJson = (await response.json()) as unknown;
});

When('I update the created product stock to {int}', async function (
  this: OrderFlowWorld,
  stock: number,
) {
  assert.ok(this.lastProductId, 'Expected a created product id');
  const response = await fetch(
    `${this.baseUrl}/products/${encodeURIComponent(this.lastProductId)}`,
    {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ stock }),
    },
  );
  this.lastHttpStatus = response.status;
  this.lastJson = (await response.json()) as unknown;
});

When('I delete the created product', async function (this: OrderFlowWorld) {
  assert.ok(this.lastProductId, 'Expected a created product id');
  const response = await fetch(
    `${this.baseUrl}/products/${encodeURIComponent(this.lastProductId)}`,
    {
      method: 'DELETE',
    },
  );
  this.lastHttpStatus = response.status;
  this.lastJson = (await response.json()) as unknown;
});

When('I fetch the created product by id', async function (this: OrderFlowWorld) {
  assert.ok(this.lastProductId, 'Expected a created product id');
  const response = await fetch(
    `${this.baseUrl}/products/${encodeURIComponent(this.lastProductId)}`,
  );
  this.lastHttpStatus = response.status;
  this.lastJson = (await response.json()) as unknown;
});

Then('the HTTP response status should be {int}', function (
  this: OrderFlowWorld,
  expectedStatus: number,
) {
  assert.equal(this.lastHttpStatus, expectedStatus);
});

Then('the product response should contain sku {string} and stock {int}', function (
  this: OrderFlowWorld,
  expectedSku: string,
  expectedStock: number,
) {
  assert.equal(typeof this.lastJson, 'object');
  assert.notEqual(this.lastJson, null);
  const product = this.lastJson as Record<string, unknown>;
  assert.equal(product.sku, expectedSku);
  assert.equal(product.stock, expectedStock);
});

Then('the product list should include sku {string}', function (
  this: OrderFlowWorld,
  expectedSku: string,
) {
  assert.ok(Array.isArray(this.lastJson), 'Expected product list array');
  const found = (this.lastJson as Array<Record<string, unknown>>).some(
    (item) => item.sku === expectedSku,
  );
  assert.ok(found, `Expected product list to contain sku ${expectedSku}`);
});
