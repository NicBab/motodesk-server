import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import { getStripeClient } from "../../config/stripe.js";
import { AppError } from "../../platform/errors/app-error.js";
import { isOrganizationBillingExempt } from "../billing/billing-access.service.js";
import type { PlatformOverviewQueryInput } from "./platform-admin.schemas.js";

// Monetary amounts are minor currency units; never combine currencies.
export async function getPlatformBilling(query: PlatformOverviewQueryInput) {
  const stripe = getStripeClient();
  const from = Date.parse(`${query.from}T00:00:00.000Z`) / 1000;
  const before = Date.parse(`${query.before}T00:00:00.000Z`) / 1000;
  const mappings = await prisma.organizationBilling.findMany({
    select: { organizationId: true, stripeCustomerId: true, stripeSubscriptionId: true },
  });
  const customers = new Set(mappings.flatMap(row => row.stripeCustomerId ? [row.stripeCustomerId] : []));
  const subscriptions = new Map(mappings.flatMap(row => row.stripeSubscriptionId ? [[row.stripeSubscriptionId, row.organizationId] as const] : []));
  const currencies = new Map<string, { currency: string; grossCollected: number; refunds: number; netCollected: number; monthlyRecurringRevenue: number; annualRecurringRevenue: number; outstandingInvoiceAmount: number }>();
  function totals(currency: string) {
    let value = currencies.get(currency);
    if (!value) {
      value = { currency, grossCollected: 0, refunds: 0, netCollected: 0, monthlyRecurringRevenue: 0, annualRecurringRevenue: 0, outstandingInvoiceAmount: 0 };
      currencies.set(currency, value);
    }
    return value;
  }
  function customerId(value: string | { id: string } | null | undefined) {
    return typeof value === "string" ? value : value?.id;
  }
  const counts = { active: 0, trialing: 0, pastDue: 0, canceled: 0, unpaid: 0, other: 0, exempt: 0, outstandingInvoices: 0, attemptedOpenInvoices: 0 };
  let scanned = 0;
  function checkLimit() {
    if (++scanned > 10000) throw new AppError(503, "Billing report exceeds the interactive scan limit.", { code: "PLATFORM_BILLING_SCAN_LIMIT" });
  }
  // Cash collections and refunds use their own event creation dates.
  for await (const charge of stripe.charges.list({ created: { gte: from, lt: before }, limit: 100 })) {
    checkLimit();
    if (customers.has(customerId(charge.customer) ?? "") && charge.paid && charge.status === "succeeded") totals(charge.currency).grossCollected += charge.amount_captured;
  }
  for await (const refund of stripe.refunds.list({ created: { gte: from, lt: before }, limit: 100, expand: ["data.charge"] })) {
    checkLimit();
    if (refund.status !== "succeeded") continue;
    const charge = typeof refund.charge === "string" ? await stripe.charges.retrieve(refund.charge) : refund.charge;
    if (charge && customers.has(customerId(charge.customer) ?? "")) totals(refund.currency).refunds += refund.amount;
  }
  // Current open invoices, independent of the historical cash date range.
  for await (const invoice of stripe.invoices.list({ status: "open", limit: 100 })) {
    checkLimit();
    if (!customers.has(customerId(invoice.customer) ?? "") || invoice.amount_remaining <= 0) continue;
    counts.outstandingInvoices++;
    totals(invoice.currency).outstandingInvoiceAmount += invoice.amount_remaining;
    if (invoice.attempted && invoice.attempt_count > 0) counts.attemptedOpenInvoices++;
  }
  for await (const subscription of stripe.subscriptions.list({ status: "all", limit: 100 })) {
    checkLimit();
    const organizationId = subscriptions.get(subscription.id);
    if (!organizationId) continue;
    if (await isOrganizationBillingExempt(organizationId)) { counts.exempt++; continue; }
    switch (subscription.status) {
      case "active": counts.active++; break;
      case "trialing": counts.trialing++; break;
      case "past_due": counts.pastDue++; break;
      case "canceled": counts.canceled++; break;
      case "unpaid": counts.unpaid++; break;
      default: counts.other++;
    }
    if (subscription.status !== "active") continue;
    // MotoDesk uses fixed monthly licensed prices. Fail rather than silently undercount unsupported pricing.
    for await (const item of stripe.subscriptionItems.list({ subscription: subscription.id, limit: 100 })) {
      checkLimit();
      const price = item.price;
      if (price.unit_amount === null || price.recurring?.interval !== "month" || price.recurring.interval_count !== 1 || price.recurring.usage_type !== "licensed") {
        throw new AppError(409, "Unsupported recurring price requires billing review.", { code: "PLATFORM_BILLING_PRICE_REVIEW" });
      }
      totals(price.currency).monthlyRecurringRevenue += price.unit_amount * (item.quantity ?? 1);
    }
  }
  for (const value of currencies.values()) {
    value.netCollected = value.grossCollected - value.refunds;
    value.annualRecurringRevenue = value.monthlyRecurringRevenue * 12;
  }
  return { mode: env.STRIPE_MODE, period: query, asOf: new Date().toISOString(), counts, currencies: [...currencies.values()] };
}
