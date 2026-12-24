import { Permissions } from "../permissions/permission.constants.js";
import { requirePermissions } from "../permissions/permission.middleware.js";
import { Router } from "express";

import {
  validateBody,
  validateParams,
} from "../../platform/validation/index.js";

import { partIdSchema } from "./part.schemas.js";

import {
  inventoryAdjustmentSchema,
  inventoryAllocationSchema,
  inventoryCycleCountSchema,
  inventoryDamageSchema,
  inventoryDeallocationSchema,
  inventoryIssueSchema,
  inventoryReceiptSchema,
  inventoryReturnSchema,
} from "./part-inventory.schemas.js";

import {
  adjustInventoryHandler,
  allocateInventoryHandler,
  cycleCountInventoryHandler,
  damageInventoryHandler,
  deallocateInventoryHandler,
  issueInventoryHandler,
  listInventoryTransactionsHandler,
  receiveInventoryHandler,
  returnInventoryHandler,
} from "./part-inventory.controller.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

router.post(
  "/adjust",
  requirePermissions(Permissions.INVENTORY_ADJUST),
  validateParams(partIdSchema),
  validateBody(inventoryAdjustmentSchema),
  adjustInventoryHandler,
);

//************************************************************** */

router.post(
  "/receive",
  requirePermissions(Permissions.INVENTORY_ADJUST),
  validateParams(partIdSchema),
  validateBody(inventoryReceiptSchema),
  receiveInventoryHandler,
);

//************************************************************** */

router.post(
  "/allocate",
  requirePermissions(Permissions.INVENTORY_ADJUST),
  validateParams(partIdSchema),
  validateBody(inventoryAllocationSchema),
  allocateInventoryHandler,
);

//************************************************************** */

router.post(
  "/deallocate",
  requirePermissions(Permissions.INVENTORY_ADJUST),
  validateParams(partIdSchema),
  validateBody(inventoryDeallocationSchema),
  deallocateInventoryHandler,
);

//************************************************************** */

router.post(
  "/issue",
  requirePermissions(Permissions.INVENTORY_ADJUST),
  validateParams(partIdSchema),
  validateBody(inventoryIssueSchema),
  issueInventoryHandler,
);

//************************************************************** */

router.post(
  "/return",
  requirePermissions(Permissions.INVENTORY_ADJUST),
  validateParams(partIdSchema),
  validateBody(inventoryReturnSchema),
  returnInventoryHandler,
);

//************************************************************** */

router.post(
  "/damage",
  requirePermissions(Permissions.INVENTORY_ADJUST),
  validateParams(partIdSchema),
  validateBody(inventoryDamageSchema),
  damageInventoryHandler,
);

//************************************************************** */

router.post(
  "/cycle-count",
  requirePermissions(Permissions.INVENTORY_ADJUST),
  validateParams(partIdSchema),
  validateBody(inventoryCycleCountSchema),
  cycleCountInventoryHandler,
);

//************************************************************** */

router.get(
  "/transactions",
  requirePermissions(Permissions.INVENTORY_VIEW),
  validateParams(partIdSchema),
  listInventoryTransactionsHandler,
);

//************************************************************** */

export default router;
