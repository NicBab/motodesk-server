import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it, mock } from "node:test";
import request from "supertest";
import { app } from "../../../src/app.js";
import { prisma } from "../../../src/config/prisma.js";
import { env } from "../../../src/config/env.js";
import { getStripeClient } from "../../../src/config/stripe.js";
import { hashPassword } from "../../../src/modules/auth/security/password.service.js";

const root = "/api/v1/platform";
const password = "MotoDeskAdminControls123!";
const ids: string[] = [];
const orgIds: string[] = [];
const suffix = randomUUID();
function cookie(response: { headers: Record<string, unknown> }, name: string) {
  const raw = response.headers["set-cookie"];
  const lines = Array.isArray(raw)
    ? raw.map(String)
    : typeof raw === "string"
      ? [raw]
      : [];
  const line = lines.find((value) => value.startsWith(`${name}=`));
  assert.ok(line, `Missing ${name}`);
  return line.split(";")[0]!;
}
async function user(label: string, role?: "ADMIN" | "SUPER_ADMIN") {
  const record = await prisma.user.create({
    data: {
      email: `${label}-${suffix}@example.com`,
      firstName: "Platform",
      lastName: label,
      passwordHash: await hashPassword(password),
      emailVerifiedAt: new Date(),
    },
  });
  ids.push(record.id);
  if (role)
    await prisma.platformAdmin.create({ data: { userId: record.id, role } });
  return record;
}
async function login(email: string, platform = false) {
  const response = await request(app)
    .post(platform ? `${root}/auth/login` : "/api/v1/auth/login")
    .send({ email, password });
  assert.equal(response.status, 200, JSON.stringify(response.body));
  const prefix = platform ? "motodesk_admin" : "motodesk";
  return {
    access: cookie(response, `${prefix}_access_token`),
    refresh: cookie(response, `${prefix}_refresh_token`),
  };
}
async function organization(label: string, ownerId: string) {
  const org = await prisma.organization.create({
    data: { name: `${label}-${suffix}`, slug: `${label}-${suffix}` },
  });
  orgIds.push(org.id);
  await prisma.membership.create({
    data: {
      organizationId: org.id,
      userId: ownerId,
      role: "OWNER",
      status: "ACTIVE",
    },
  });
  return org.id;
}
function stream<T>(rows: T[]) {
  return (async function* () {
    yield* rows;
  })();
}

describe("New platform endpoint security", () => {
  let superId: string,
    adminId: string,
    targetId: string,
    targetEmail: string,
    orgId: string;
  let superCookie: string, adminCookie: string, clientCookie: string;
  const action = (id: string, access: string, body: object) =>
    request(app)
      .post(`${root}/users/${id}/account-action`)
      .set("Cookie", access)
      .send(body);
  const billing = (access: string) =>
    request(app).get(`${root}/billing/overview`).set("Cookie", access);
  before(async () => {
    const superUser = await user("super", "SUPER_ADMIN");
    const admin = await user("admin", "ADMIN");
    const target = await user("target");
    superId = superUser.id;
    adminId = admin.id;
    targetId = target.id;
    targetEmail = target.email;
    orgId = await organization("paid", targetId);
    superCookie = (await login(superUser.email, true)).access;
    adminCookie = (await login(admin.email, true)).access;
    clientCookie = (await login(target.email)).access;
  });
  after(async () => {
    mock.restoreAll();
    await prisma.auditLog.deleteMany({
      where: {
        OR: [{ actorUserId: { in: ids } }, { organizationId: { in: orgIds } }],
      },
    });
    await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  });
  it("rejects unauthenticated and client-audience requests", async () => {
    assert.equal(
      (await request(app).get(`${root}/billing/overview`)).status,
      401,
    );
    assert.equal((await billing(clientCookie)).status, 401);
    assert.equal(
      (
        await request(app)
          .post(`${root}/users/${targetId}/account-action`)
          .send({ action: "SUSPEND", confirmed: true })
      ).status,
      401,
    );
    assert.equal(
      (
        await action(targetId, clientCookie, {
          action: "SUSPEND",
          confirmed: true,
        })
      ).status,
      401,
    );
  });
  it("rejects regular admin mutations, self actions and protected admin targets", async () => {
    for (const [id, access] of [
      [targetId, adminCookie],
      [superId, superCookie],
      [adminId, superCookie],
    ] as const) {
      assert.equal(
        (await action(id, access, { action: "SUSPEND", confirmed: true }))
          .status,
        403,
      );
    }
    assert.equal(
      (await prisma.user.findUniqueOrThrow({ where: { id: targetId } }))
        .isActive,
      true,
    );
  });
  it("rejects invalid confirmation, unknown actions and extra properties", async () => {
    for (const body of [
      { action: "SUSPEND" },
      { action: "SUSPEND", confirmed: false },
      { action: "DELETE", confirmed: true },
      { action: "SUSPEND", confirmed: true, isActive: false },
    ]) {
      assert.equal((await action(targetId, superCookie, body)).status, 400);
    }
    assert.equal(
      (
        await action(`missing-${suffix}`, superCookie, {
          action: "SUSPEND",
          confirmed: true,
        })
      ).status,
      404,
    );
    assert.equal(
      (await prisma.user.findUniqueOrThrow({ where: { id: targetId } }))
        .isActive,
      true,
    );
  });
  it("revokes existing sessions without suspending the account", async () => {
    const session = await login(targetEmail);
    const response = await action(targetId, superCookie, {
      action: "REVOKE_SESSIONS",
      confirmed: true,
    });
    assert.equal(response.status, 200, JSON.stringify(response.body));
    assert.equal(response.body.data.isActive, true);
    assert.ok(response.body.data.revokedSessionCount >= 2);
    assert.equal(
      await prisma.session.count({
        where: { userId: targetId, revokedAt: null },
      }),
      0,
    );
    assert.equal(
      (await request(app).get("/api/v1/auth/me").set("Cookie", session.access))
        .status,
      401,
    );
    assert.equal(
      (
        await request(app)
          .post("/api/v1/auth/refresh")
          .set("Cookie", session.refresh)
          .send({})
      ).status,
      401,
    );
  });
  it("suspends and reactivates with audit records, preserving membership and revocation", async () => {
    const session = await login(targetEmail);
    const membership = await prisma.membership.findFirstOrThrow({
      where: { userId: targetId, organizationId: orgId },
    });
    const suspended = await action(targetId, superCookie, {
      action: "SUSPEND",
      confirmed: true,
    });
    assert.equal(suspended.status, 200, JSON.stringify(suspended.body));
    assert.equal(suspended.body.data.isActive, false);
    assert.equal(
      (await prisma.user.findUniqueOrThrow({ where: { id: targetId } }))
        .isActive,
      false,
    );
    assert.equal(
      await prisma.session.count({
        where: { userId: targetId, revokedAt: null },
      }),
      0,
    );
    assert.equal(
      (await request(app).get("/api/v1/auth/me").set("Cookie", session.access))
        .status,
      401,
    );
    assert.equal(
      (
        await request(app)
          .post("/api/v1/auth/login")
          .send({ email: targetEmail, password })
      ).status,
      403,
    );
    const restored = await action(targetId, superCookie, {
      action: "REACTIVATE",
      confirmed: true,
    });
    assert.equal(restored.status, 200, JSON.stringify(restored.body));
    assert.equal(restored.body.data.isActive, true);
    assert.equal(
      (
        await request(app)
          .post("/api/v1/auth/refresh")
          .set("Cookie", session.refresh)
          .send({})
      ).status,
      401,
    );
    await login(targetEmail);
    assert.equal(
      (
        await prisma.membership.findUniqueOrThrow({
          where: { id: membership.id },
        })
      ).status,
      membership.status,
    );
    for (const name of ["revoke_sessions", "suspend", "reactivate"]) {
      assert.equal(
        await prisma.auditLog.count({
          where: {
            actorUserId: superId,
            resourceId: targetId,
            action: `platform.account.${name}`,
          },
        }),
        1,
      );
    }
  });
  it("rejects invalid billing date ranges before Stripe access", async () => {
    assert.equal(
      (
        await billing(adminCookie).query({
          from: "2020-01-02",
          before: "2020-01-01",
        })
      ).status,
      400,
    );
  });
  it("reports only mapped Stripe records and excludes exempt subscriptions from MRR", async () => {
    assert.equal(
      env.STRIPE_MODE,
      "test",
      "Run this suite in Stripe test mode only.",
    );
    const stripe = getStripeClient();
    const customer = `cus_${suffix}`,
      sub = `sub_${suffix}`,
      exemptCustomer = `cus_exempt_${suffix}`,
      exemptSub = `sub_exempt_${suffix}`;
    await prisma.organizationBilling.create({
      data: {
        organizationId: orgId,
        stripeCustomerId: customer,
        stripeSubscriptionId: sub,
      },
    });
    await prisma.platformAdmin.update({
      where: { userId: superId },
      data: { billingExempt: true },
    });
    const exemptOrg = await organization("exempt", superId);
    await prisma.organizationBilling.create({
      data: {
        organizationId: exemptOrg,
        stripeCustomerId: exemptCustomer,
        stripeSubscriptionId: exemptSub,
      },
    });
    const charge = (customer: string, amount_captured: number) => ({
      customer,
      amount_captured,
      currency: "usd",
      paid: true,
      status: "succeeded",
    });
    mock.method(stripe.charges, "list", () =>
      stream([charge(customer, 10000), charge("cus_unmapped", 90000)]),
    );
    mock.method(stripe.refunds, "list", () =>
      stream([
        {
          status: "succeeded",
          charge: charge(customer, 10000),
          currency: "usd",
          amount: 1000,
        },
        {
          status: "succeeded",
          charge: charge("cus_unmapped", 90000),
          currency: "usd",
          amount: 8000,
        },
      ]),
    );
    mock.method(stripe.invoices, "list", () =>
      stream([
        {
          customer,
          currency: "usd",
          amount_remaining: 500,
          attempted: true,
          attempt_count: 1,
        },
        { customer: "cus_unmapped", currency: "usd", amount_remaining: 9000 },
      ]),
    );
    mock.method(stripe.subscriptions, "list", () =>
      stream([
        { id: sub, status: "active" },
        { id: exemptSub, status: "active" },
        { id: "sub_unmapped", status: "active" },
      ]),
    );
    const items = mock.method(stripe.subscriptionItems, "list", () =>
      stream([
        {
          quantity: 2,
          price: {
            currency: "usd",
            unit_amount: 1000,
            recurring: {
              interval: "month",
              interval_count: 1,
              usage_type: "licensed",
            },
          },
        },
      ]),
    );
    try {
      const response = await billing(adminCookie).query({
        from: "2020-01-01",
        before: "2020-01-02",
      });
      assert.equal(response.status, 200, JSON.stringify(response.body));
      const data = response.body.data;
      assert.equal(data.mode, "test");
      assert.equal(data.counts.active, 1);
      assert.equal(data.counts.exempt, 1);
      assert.equal(data.counts.outstandingInvoices, 1);
      assert.equal(data.counts.attemptedOpenInvoices, 1);
      assert.deepEqual(data.currencies, [
        {
          currency: "usd",
          grossCollected: 10000,
          refunds: 1000,
          netCollected: 9000,
          monthlyRecurringRevenue: 2000,
          annualRecurringRevenue: 24000,
          outstandingInvoiceAmount: 500,
        },
      ]);
      assert.equal(items.mock.callCount(), 1);
    } finally {
      mock.restoreAll();
    }
  });
});
