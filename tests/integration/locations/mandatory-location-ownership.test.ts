import assert from "node:assert/strict";
import { test } from "node:test";
import { prisma } from "../../../src/config/prisma.js";

const models = ["Part", "Vendor", "PurchaseOrder", "PartReturn", "RepairOrder", "Sale", "ServiceAppointment", "ServiceBay", "EmployeeTimeEntry"];

for (const model of models) {
  test(`${model} requires a shop in its own organization`, async () => {
    const columns = await prisma.$queryRaw<Array<{ is_nullable: string }>>`
      SELECT is_nullable FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND table_name = ${model} AND column_name = 'shopLocationId'
    `;
    assert.deepEqual(columns, [{ is_nullable: "NO" }]);
    const constraints = await prisma.$queryRaw<Array<{ validated: boolean }>>`
      SELECT c.convalidated AS validated
      FROM pg_constraint c
      JOIN pg_class t ON t.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      WHERE n.nspname = current_schema() AND t.relname = ${model}
        AND c.contype = 'f'
        AND c.conname = ${`${model}_organizationId_shopLocationId_fkey`}
        AND pg_get_constraintdef(c.oid) LIKE '%FOREIGN KEY ("organizationId", "shopLocationId") REFERENCES %"ShopLocation"("organizationId", id)%'
    `;
    assert.deepEqual(constraints, [{ validated: true }]);
  });
}
