import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { describe, it } from "node:test";
import { prisma } from "../../../src/config/prisma.js";
import { createAuthenticatedAgent } from "../helpers/billing-authenticated-agent.js";
import { defaultShopLocationId } from "../helpers/service-bay-location.fixture.js";

describe("Secondary repair order shop isolation", () => {
  it("rejects missing and mismatched shop context on all six secondary mutations", async () => {
    const { agent, organizationId } = await createAuthenticatedAgent();
    const mainId = await defaultShopLocationId(organizationId);
    const other = await prisma.shopLocation.create({ data: {
      organizationId, name: "Second Shop", code: "SECOND", status: "ACTIVE",
    }});
    const base = `/api/v1/organizations/${organizationId}`;
    const customer = await agent.post(`${base}/customers`).send({
      type: "INDIVIDUAL", firstName: "Location", lastName: "Test",
    });
    assert.equal(customer.status, 201, JSON.stringify(customer.body));
    const vehicle = await agent.post(`${base}/vehicles`).send({
      customerId: customer.body.data.id, make: "Honda", model: "CRF450R",
      vin: `LOCATION-${randomUUID()}`, type: "MOTORCYCLE",
    });
    assert.equal(vehicle.status, 201, JSON.stringify(vehicle.body));
    const ro = await agent.post(`${base}/repair-orders`)
      .set("X-Shop-Location-Id", mainId).send({
        customerId: customer.body.data.id, vehicleId: vehicle.body.data.id,
        complaint: "Shop isolation fixture",
      });
    assert.equal(ro.status, 201, JSON.stringify(ro.body));
    const id = ro.body.data.id as string;
    try {
      const routes = [
        ["reopen", { notes: "Test reopen" }],
        ["additional-work/parts-review", { notes: "Test review" }],
        ["additional-approval/request", { notes: "Test request" }],
        ["additional-approval/approve", { approvalMethod: "PHONE", approvedBy: "Test" }],
        ["additional-approval/decline", { notes: "Test decline" }],
        ["labor-lines/unused-line/cancel", { notes: "Test cancel" }],
      ] as const;
      for (const [path, body] of routes) {
        const url = `${base}/repair-orders/${id}/${path}`;
        const missing = await agent.post(url).send(body);
        assert.equal(missing.status, 400, `${path}: ${JSON.stringify(missing.body)}`);
        assert.equal(missing.body.code, "SHOP_LOCATION_ID_REQUIRED");
        const wrong = await agent.post(url).set("X-Shop-Location-Id", other.id).send(body);
        assert.equal(wrong.status, 404, `${path}: ${JSON.stringify(wrong.body)}`);
        assert.equal(wrong.body.code, "REPAIR_ORDER_NOT_FOUND");
      }
      const unchanged = await prisma.repairOrder.findUniqueOrThrow({ where: { id } });
      assert.equal(unchanged.status, ro.body.data.status);
      assert.equal(unchanged.shopLocationId, mainId);
    } finally {
      await prisma.repairOrder.delete({ where: { id } });
      await prisma.vehicle.delete({ where: { id: vehicle.body.data.id } });
      await prisma.customer.delete({ where: { id: customer.body.data.id } });
      await prisma.shopLocation.delete({ where: { id: other.id } });
    }
  });
});
