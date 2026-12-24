import { Permissions } from "../permissions/permission.constants.js";
import { requirePermissions } from "../permissions/permission.middleware.js";
import { Router } from "express";

import {
  validateBody,
  validateParams,
} from "../../platform/validation/index.js";

import { repairOrderIdSchema } from "./repair-order.schemas.js";

import {
  createRepairOrderPartLineHandler,
  deleteRepairOrderPartLineHandler,
  getRepairOrderPartLineHandler,
  listRepairOrderPartLinesHandler,
  updateRepairOrderPartLineHandler,
  allocateRepairOrderPartLineHandler,
  deallocateRepairOrderPartLineHandler,
  issueRepairOrderPartLineHandler,
  installRepairOrderPartLineHandler,
  markRepairOrderPartToBeOrderedHandler,
  pullRepairOrderPartHandler,
  stageRepairOrderPartHandler,
} from "./repair-order-part.controller.js";

import {
  allocateRepairOrderPartSchema,
  createRepairOrderPartLineSchema,
  repairOrderPartParamsSchema,
  updateRepairOrderPartLineSchema,
  deallocateRepairOrderPartSchema,
  issueRepairOrderPartSchema,
  installRepairOrderPartSchema,
  markRepairOrderPartToBeOrderedSchema,
  pullRepairOrderPartSchema,
  stageRepairOrderPartSchema,
} from "./repair-order-part.schemas.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

router.post(
  "/",
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  validateParams(repairOrderIdSchema),
  validateBody(createRepairOrderPartLineSchema),
  createRepairOrderPartLineHandler,
);

//************************************************************** */

router.get(
  "/",
  requirePermissions(Permissions.REPAIR_ORDERS_VIEW),
  validateParams(repairOrderIdSchema),
  listRepairOrderPartLinesHandler,
);

//************************************************************** */

router.post(
  "/:partLineId/pull",
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  validateParams(repairOrderPartParamsSchema),
  validateBody(pullRepairOrderPartSchema),
  pullRepairOrderPartHandler,
);

//************************************************************** */

router.post(
  "/:partLineId/stage",
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  validateParams(repairOrderPartParamsSchema),
  validateBody(stageRepairOrderPartSchema),
  stageRepairOrderPartHandler,
);

//************************************************************** */

router.post(
  "/:partLineId/allocate",
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  validateParams(repairOrderPartParamsSchema),
  validateBody(allocateRepairOrderPartSchema),
  allocateRepairOrderPartLineHandler,
);

//************************************************************** */

router.post(
  "/:partLineId/deallocate",
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  validateParams(repairOrderPartParamsSchema),
  validateBody(deallocateRepairOrderPartSchema),
  deallocateRepairOrderPartLineHandler,
);

//************************************************************** */

router.post(
  "/:partLineId/issue",
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  validateParams(repairOrderPartParamsSchema),
  validateBody(issueRepairOrderPartSchema),
  issueRepairOrderPartLineHandler,
);

//************************************************************** */

router.post(
  "/:partLineId/install",
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  validateParams(repairOrderPartParamsSchema),
  validateBody(installRepairOrderPartSchema),
  installRepairOrderPartLineHandler,
);

//************************************************************** */

router.post(
  "/:partLineId/to-be-ordered",
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  validateParams(repairOrderPartParamsSchema),
  validateBody(markRepairOrderPartToBeOrderedSchema),
  markRepairOrderPartToBeOrderedHandler,
);

//************************************************************** */

router.get(
  "/:partLineId",
  requirePermissions(Permissions.REPAIR_ORDERS_VIEW),
  validateParams(repairOrderPartParamsSchema),
  getRepairOrderPartLineHandler,
);

//************************************************************** */

router.patch(
  "/:partLineId",
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  validateParams(repairOrderPartParamsSchema),
  validateBody(updateRepairOrderPartLineSchema),
  updateRepairOrderPartLineHandler,
);

//************************************************************** */

router.delete(
  "/:partLineId",
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  validateParams(repairOrderPartParamsSchema),
  deleteRepairOrderPartLineHandler,
);

//************************************************************** */

export default router;
