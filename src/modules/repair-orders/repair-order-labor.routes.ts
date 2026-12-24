import { Permissions } from "../permissions/permission.constants.js";
import { requirePermissions } from "../permissions/permission.middleware.js";
import { Router } from "express";

import {
  validateBody,
  validateParams,
} from "../../platform/validation/index.js";

import {
  createRepairOrderLaborLineSchema,
  repairOrderLaborParamsSchema,
  updateRepairOrderLaborLineSchema,
  startRepairOrderLaborLineSchema,
  completeRepairOrderLaborLineSchema,
} from "./repair-order-labor.schemas.js";

import { repairOrderIdSchema } from "./repair-order.schemas.js";

import {
  createRepairOrderLaborLineHandler,
  deleteRepairOrderLaborLineHandler,
  getRepairOrderLaborLineHandler,
  listRepairOrderLaborLinesHandler,
  updateRepairOrderLaborLineHandler,
  startRepairOrderLaborLineHandler,
  completeRepairOrderLaborLineHandler,
} from "./repair-order-labor.controller.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

router.post(
  "/",
  requirePermissions(Permissions.LABOR_CREATE),
  validateParams(repairOrderIdSchema),
  validateBody(createRepairOrderLaborLineSchema),
  createRepairOrderLaborLineHandler,
);

//************************************************************** */

router.get(
  "/",
  requirePermissions(Permissions.LABOR_VIEW),
  validateParams(repairOrderIdSchema),
  listRepairOrderLaborLinesHandler,
);

//************************************************************** */

router.post(
  "/:laborLineId/start",
  requirePermissions(Permissions.LABOR_UPDATE),
  validateParams(repairOrderLaborParamsSchema),
  validateBody(startRepairOrderLaborLineSchema),
  startRepairOrderLaborLineHandler,
);

//************************************************************** */

router.post(
  "/:laborLineId/complete",
  requirePermissions(Permissions.LABOR_UPDATE),
  validateParams(repairOrderLaborParamsSchema),
  validateBody(completeRepairOrderLaborLineSchema),
  completeRepairOrderLaborLineHandler,
);

//************************************************************** */

router.get(
  "/:laborLineId",
  requirePermissions(Permissions.LABOR_VIEW),
  validateParams(repairOrderLaborParamsSchema),
  getRepairOrderLaborLineHandler,
);

//************************************************************** */

router.patch(
  "/:laborLineId",
  requirePermissions(Permissions.LABOR_UPDATE),
  validateParams(repairOrderLaborParamsSchema),
  validateBody(updateRepairOrderLaborLineSchema),
  updateRepairOrderLaborLineHandler,
);

//************************************************************** */

router.delete(
  "/:laborLineId",
  requirePermissions(Permissions.LABOR_DELETE),
  validateParams(repairOrderLaborParamsSchema),
  deleteRepairOrderLaborLineHandler,
);

//************************************************************** */

export default router;
