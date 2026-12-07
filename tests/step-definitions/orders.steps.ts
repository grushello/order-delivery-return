import { DataTable, Then, When } from '@cucumber/cucumber';
import { PostOffice } from 'mercury-composable';
import assert from 'node:assert/strict';
import type { OrderFlowWorld } from '../support/world.js';

function parseOrderRow(table: DataTable) {
  const [row] = table.hashes();
  assert.ok(row, 'Expected order row in DataTable');
  return {
    customerName: row.customerName,
    deliveryAddress: row.deliveryAddress,
    quantity: Number(row.quantity),
  };
}

When('I place an order for that product:', async function (
  this: OrderFlowWorld,
  table: DataTable,
) {
  assert.ok(this.lastProductId, 'Expected a created product id');
  const orderInput = parseOrderRow(table);

  const response = await fetch(`${this.baseUrl}/orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      ...orderInput,
      productId: this.lastProductId,
    }),
  });

  this.lastHttpStatus = response.status;
  this.lastJson = (await response.json()) as unknown;

  if (
    response.ok &&
    typeof this.lastJson === 'object' &&
    this.lastJson !== null &&
    'id' in this.lastJson &&
    typeof this.lastJson.id === 'string'
  ) {
    this.lastOrderId = this.lastJson.id;
  }
});

When('I transition the order status to {string}', async function (
  this: OrderFlowWorld,
  status: string,
) {
  assert.ok(this.lastOrderId, 'Expected an order id');
  const response = await fetch(
    `${this.baseUrl}/orders/${encodeURIComponent(this.lastOrderId)}/status`,
    {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status }),
    },
  );
  this.lastHttpStatus = response.status;
  this.lastJson = (await response.json()) as unknown;
});

When(
  'I request a return for the order with reason {string}',
  async function (this: OrderFlowWorld, returnReason: string) {
    assert.ok(this.lastOrderId, 'Expected an order id');
    const response = await fetch(
      `${this.baseUrl}/orders/${encodeURIComponent(this.lastOrderId)}/status`,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          status: 'RETURN_REQUESTED',
          returnReason,
        }),
      },
    );
    this.lastHttpStatus = response.status;
    this.lastJson = (await response.json()) as unknown;
  },
);

Then('the order response should have status {string}', function (
  this: OrderFlowWorld,
  expectedStatus: string,
) {
  assert.equal(typeof this.lastJson, 'object');
  assert.notEqual(this.lastJson, null);
  const order = this.lastJson as Record<string, unknown>;
  assert.equal(order.status, expectedStatus);
});

Then(
  'the order response should have status {string} and totalAmount {int}',
  function (this: OrderFlowWorld, expectedStatus: string, expectedTotal: number) {
    assert.equal(typeof this.lastJson, 'object');
    assert.notEqual(this.lastJson, null);
    const order = this.lastJson as Record<string, unknown>;
    assert.equal(order.status, expectedStatus);
    assert.equal(order.totalAmount, expectedTotal);
  },
);

When('I invoke Mercury route {string} for that product:', async function (
  this: OrderFlowWorld,
  route: string,
  table: DataTable,
) {
  assert.ok(this.lastProductId, 'Expected a created product id');
  const orderInput = parseOrderRow(table);
  const po = new PostOffice(`${this.baseUrl}/api/event`);
  const reply = await po.request(route, {
    ...orderInput,
    productId: this.lastProductId,
  });
  this.lastMercuryReply = reply;

  if (
    !reply.hasError() &&
    typeof reply.body === 'object' &&
    reply.body !== null &&
    'id' in reply.body &&
    typeof reply.body.id === 'string'
  ) {
    this.lastOrderId = reply.body.id;
  }
});

When(
  'I invoke Mercury route {string} for the created Mercury order to {string}',
  async function (this: OrderFlowWorld, route: string, status: string) {
    assert.ok(this.lastOrderId, 'Expected a created order id');
    const po = new PostOffice(`${this.baseUrl}/api/event`);
    this.lastMercuryReply = await po.request(
      route,
      { status },
      { headers: { id: this.lastOrderId } },
    );
  },
);

Then('the Mercury order reply should have status {string}', function (
  this: OrderFlowWorld,
  expectedStatus: string,
) {
  assert.ok(this.lastMercuryReply, 'Expected Mercury reply envelope');
  assert.equal(typeof this.lastMercuryReply.body, 'object');
  assert.notEqual(this.lastMercuryReply.body, null);
  const body = this.lastMercuryReply.body as Record<string, unknown>;
  assert.equal(body.status, expectedStatus);
});

Then(
  'the Mercury order reply should have status {string} and totalAmount {int}',
  function (this: OrderFlowWorld, expectedStatus: string, expectedTotal: number) {
    assert.ok(this.lastMercuryReply, 'Expected Mercury reply envelope');
    assert.equal(typeof this.lastMercuryReply.body, 'object');
    assert.notEqual(this.lastMercuryReply.body, null);
    const body = this.lastMercuryReply.body as Record<string, unknown>;
    assert.equal(body.status, expectedStatus);
    assert.equal(body.totalAmount, expectedTotal);
  },
);
