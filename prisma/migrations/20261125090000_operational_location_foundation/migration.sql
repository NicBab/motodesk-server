BEGIN;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM "ShopLocation" WHERE "isDefault" AND "status" = 'ACTIVE' GROUP BY "organizationId" HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'Multiple active default shops; resolve before migration';
  END IF;
END $$;

ALTER TABLE "Part" ADD COLUMN "shopLocationId" TEXT;
UPDATE "Part" AS t SET "shopLocationId" = s."id" FROM "ShopLocation" AS s WHERE s."organizationId" = t."organizationId" AND s."isDefault" AND s."status" = 'ACTIVE';
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "Part" WHERE "shopLocationId" IS NULL) THEN RAISE EXCEPTION 'Part: missing active default shop'; END IF; END $$;
CREATE INDEX "Part_organizationId_shopLocationId_idx" ON "Part"("organizationId", "shopLocationId");
ALTER TABLE "Part" ADD CONSTRAINT "Part_organizationId_shopLocationId_fkey" FOREIGN KEY ("organizationId", "shopLocationId") REFERENCES "ShopLocation"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Vendor" ADD COLUMN "shopLocationId" TEXT;
UPDATE "Vendor" AS t SET "shopLocationId" = s."id" FROM "ShopLocation" AS s WHERE s."organizationId" = t."organizationId" AND s."isDefault" AND s."status" = 'ACTIVE';
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "Vendor" WHERE "shopLocationId" IS NULL) THEN RAISE EXCEPTION 'Vendor: missing active default shop'; END IF; END $$;
CREATE INDEX "Vendor_organizationId_shopLocationId_idx" ON "Vendor"("organizationId", "shopLocationId");
ALTER TABLE "Vendor" ADD CONSTRAINT "Vendor_organizationId_shopLocationId_fkey" FOREIGN KEY ("organizationId", "shopLocationId") REFERENCES "ShopLocation"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PurchaseOrder" ADD COLUMN "shopLocationId" TEXT;
UPDATE "PurchaseOrder" AS t SET "shopLocationId" = s."id" FROM "ShopLocation" AS s WHERE s."organizationId" = t."organizationId" AND s."isDefault" AND s."status" = 'ACTIVE';
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "PurchaseOrder" WHERE "shopLocationId" IS NULL) THEN RAISE EXCEPTION 'PurchaseOrder: missing active default shop'; END IF; END $$;
CREATE INDEX "PurchaseOrder_organizationId_shopLocationId_idx" ON "PurchaseOrder"("organizationId", "shopLocationId");
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_organizationId_shopLocationId_fkey" FOREIGN KEY ("organizationId", "shopLocationId") REFERENCES "ShopLocation"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PartReturn" ADD COLUMN "shopLocationId" TEXT;
UPDATE "PartReturn" AS t SET "shopLocationId" = s."id" FROM "ShopLocation" AS s WHERE s."organizationId" = t."organizationId" AND s."isDefault" AND s."status" = 'ACTIVE';
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "PartReturn" WHERE "shopLocationId" IS NULL) THEN RAISE EXCEPTION 'PartReturn: missing active default shop'; END IF; END $$;
CREATE INDEX "PartReturn_organizationId_shopLocationId_idx" ON "PartReturn"("organizationId", "shopLocationId");
ALTER TABLE "PartReturn" ADD CONSTRAINT "PartReturn_organizationId_shopLocationId_fkey" FOREIGN KEY ("organizationId", "shopLocationId") REFERENCES "ShopLocation"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Sale" ADD COLUMN "shopLocationId" TEXT;
UPDATE "Sale" AS t SET "shopLocationId" = s."id" FROM "ShopLocation" AS s WHERE s."organizationId" = t."organizationId" AND s."isDefault" AND s."status" = 'ACTIVE';
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "Sale" WHERE "shopLocationId" IS NULL) THEN RAISE EXCEPTION 'Sale: missing active default shop'; END IF; END $$;
CREATE INDEX "Sale_organizationId_shopLocationId_idx" ON "Sale"("organizationId", "shopLocationId");
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_organizationId_shopLocationId_fkey" FOREIGN KEY ("organizationId", "shopLocationId") REFERENCES "ShopLocation"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "EmployeeTimeEntry" ADD COLUMN "shopLocationId" TEXT;
UPDATE "EmployeeTimeEntry" AS t SET "shopLocationId" = s."id" FROM "ShopLocation" AS s WHERE s."organizationId" = t."organizationId" AND s."isDefault" AND s."status" = 'ACTIVE';
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "EmployeeTimeEntry" WHERE "shopLocationId" IS NULL) THEN RAISE EXCEPTION 'EmployeeTimeEntry: missing active default shop'; END IF; END $$;
CREATE INDEX "EmployeeTimeEntry_organizationId_shopLocationId_idx" ON "EmployeeTimeEntry"("organizationId", "shopLocationId");
ALTER TABLE "EmployeeTimeEntry" ADD CONSTRAINT "EmployeeTimeEntry_organizationId_shopLocationId_fkey" FOREIGN KEY ("organizationId", "shopLocationId") REFERENCES "ShopLocation"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

DO $$ BEGIN IF EXISTS (SELECT 1 FROM "Sale" a JOIN "RepairOrder" b ON a."repairOrderId" = b."id" WHERE a."shopLocationId" IS DISTINCT FROM b."shopLocationId" OR a."organizationId" <> b."organizationId") THEN RAISE EXCEPTION 'Sale.repairOrderId: conflicting location ownership'; END IF; END $$;
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "PartReturn" a JOIN "RepairOrder" b ON a."repairOrderId" = b."id" WHERE a."shopLocationId" IS DISTINCT FROM b."shopLocationId" OR a."organizationId" <> b."organizationId") THEN RAISE EXCEPTION 'PartReturn.repairOrderId: conflicting location ownership'; END IF; END $$;
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "PartReturn" a JOIN "PurchaseOrder" b ON a."purchaseOrderId" = b."id" WHERE a."shopLocationId" IS DISTINCT FROM b."shopLocationId" OR a."organizationId" <> b."organizationId") THEN RAISE EXCEPTION 'PartReturn.purchaseOrderId: conflicting location ownership'; END IF; END $$;
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "PartReturn" a JOIN "Part" b ON a."partId" = b."id" WHERE a."shopLocationId" IS DISTINCT FROM b."shopLocationId" OR a."organizationId" <> b."organizationId") THEN RAISE EXCEPTION 'PartReturn.partId: conflicting location ownership'; END IF; END $$;
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "PurchaseOrder" a JOIN "Vendor" b ON a."vendorId" = b."id" WHERE a."shopLocationId" IS DISTINCT FROM b."shopLocationId" OR a."organizationId" <> b."organizationId") THEN RAISE EXCEPTION 'PurchaseOrder.vendorId: conflicting location ownership'; END IF; END $$;

COMMIT;
