BEGIN;
CREATE UNIQUE INDEX "Part_organizationId_shopLocationId_partNumber_key" ON "Part"("organizationId", "shopLocationId", "partNumber");
CREATE UNIQUE INDEX "Vendor_organizationId_shopLocationId_name_key" ON "Vendor"("organizationId", "shopLocationId", "name");
DROP INDEX "Part_organizationId_partNumber_key";
DROP INDEX "Vendor_organizationId_name_key";
COMMIT;
