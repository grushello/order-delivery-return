import { DataTable, Then, When } from '@cucumber/cucumber';
import { PostOffice } from 'mercury-composable';
import assert from 'node:assert/strict';
import type { OrderFlowWorld } from '../support/world.js';

When('I invoke Mercury route {string} with payload:', async function (
  this: OrderFlowWorld,
  route: string,
  table: DataTable,
) {
  const [row] = table.hashes();
  assert.ok(row, 'Expected payload row in DataTable');

  const payload = {
    name: row.name,
    description: row.description,
    price: Number(row.price),
    sku: row.sku,
    stock: Number(row.stock),
  };

  const po = new PostOffice(`${this.baseUrl}/api/event`);
  const reply = await po.request(route, payload);
  this.lastMercuryReply = reply;

  if (
    !reply.hasError() &&
    typeof reply.body === 'object' &&
    reply.body !== null &&
    'id' in reply.body &&
    typeof reply.body.id === 'string'
  ) {
    this.lastProductId = reply.body.id;
    this.createdProductIds.push(reply.body.id);
  }
});

When('I invoke Mercury route {string} for the created Mercury product', async function (
  this: OrderFlowWorld,
  route: string,
) {
  assert.ok(this.lastProductId, 'Expected a created product id');
  const po = new PostOffice(`${this.baseUrl}/api/event`);
  this.lastMercuryReply = await po.request(route, undefined, {
    headers: { id: this.lastProductId },
  });
});

When('I invoke Mercury route {string} with header id {string}', async function (
  this: OrderFlowWorld,
  route: string,
  id: string,
) {
  const po = new PostOffice(`${this.baseUrl}/api/event`);
  this.lastMercuryReply = await po.request(route, undefined, {
    headers: { id },
  });
});

Then('the Mercury reply status should be {int}', function (
  this: OrderFlowWorld,
  expectedStatus: number,
) {
  assert.ok(this.lastMercuryReply, 'Expected a Mercury reply envelope');
  assert.equal(this.lastMercuryReply.getStatus(), expectedStatus);
});

Then('the Mercury reply body should have sku {string}', function (
  this: OrderFlowWorld,
  expectedSku: string,
) {
  assert.ok(this.lastMercuryReply, 'Expected a Mercury reply envelope');
  assert.equal(typeof this.lastMercuryReply.body, 'object');
  assert.notEqual(this.lastMercuryReply.body, null);
  const body = this.lastMercuryReply.body as Record<string, unknown>;
  assert.equal(body.sku, expectedSku);
});

Then('the Mercury reply body should contain {string}', function (
  this: OrderFlowWorld,
  expectedText: string,
) {
  assert.ok(this.lastMercuryReply, 'Expected a Mercury reply envelope');
  const text =
    typeof this.lastMercuryReply.body === 'string'
      ? this.lastMercuryReply.body
      : JSON.stringify(this.lastMercuryReply.body);
  assert.ok(
    text.includes(expectedText),
    `Expected "${text}" to contain "${expectedText}"`,
  );
});
