import { Permissions } from "../permissions/permission.constants.js";
import { requirePermissions } from "../permissions/permission.middleware.js";

import { Router } from "express";

import { z } from "zod";

import { authenticateRequest } from "../auth/index.js";

import { requireOrganizationAccess } from "../organizations/index.js";

import { initializeRequestContext } from "../../platform/request/request.middleware.js";

import { requireLocationAccess } from "../locations/location-access.middleware.js";

import { requireRepairOrderLocationAccess } from "./repair-order-location-access.middleware.js";

import {
  validateBody,
  validateParams,
} from "../../platform/validation/index.js";

import {
  pauseRepairOrderWorkHandler,
  resumeRepairOrderWorkHandler,
} from "./repair-order-work-status.controller.js";

import {
  pauseRepairOrderWorkSchema,
  resumeRepairOrderWorkSchema,
} from "./repair-order-work-status.schemas.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

const repairOrderWorkStatusParamsSchema = z.object({
  repairOrderId: z.string().min(1),
});

//************************************************************** */
// Pause

router.post(
  "/repair-orders/:repairOrderId/pause",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  requireLocationAccess,
  validateParams(repairOrderWorkStatusParamsSchema),
  requireRepairOrderLocationAccess,
  validateBody(pauseRepairOrderWorkSchema),
  pauseRepairOrderWorkHandler,
);

//************************************************************** */
// Resume

router.post(
  "/repair-orders/:repairOrderId/resume",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.REPAIR_ORDERS_UPDATE),
  requireLocationAccess,
  validateParams(repairOrderWorkStatusParamsSchema),
  requireRepairOrderLocationAccess,
  validateBody(resumeRepairOrderWorkSchema),
  resumeRepairOrderWorkHandler,
);

//************************************************************** */

export default router;
