import { Permissions } from "../permissions/permission.constants.js";
import { requirePermissions } from "../permissions/permission.middleware.js";
import { requireLocationAccess } from "../locations/location-access.middleware.js";
import { requireRepairOrderLocationAccess } from "../repair-orders/repair-order-location-access.middleware.js";
import { Router } from "express";
import { z } from "zod";

import { authenticateRequest } from "../auth/index.js";

import { requireOrganizationAccess } from "../organizations/index.js";

import { initializeRequestContext } from "../../platform/request/request.middleware.js";

import {
  validateBody,
  validateParams,
} from "../../platform/validation/index.js";

import {
  assignTechnicianHandler,
  reassignTechnicianHandler,
  removeTechnicianAssignmentHandler,
} from "./technician-assignment.controller.js";

import {
  assignTechnicianSchema,
  reassignTechnicianSchema,
  removeTechnicianAssignmentSchema,
} from "./technician-assignment.schemas.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

const technicianAssignmentParamsSchema = z.object({
  repairOrderId: z.string().min(1),
});

//************************************************************** */

router.post(
  "/repair-orders/:repairOrderId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.REPAIR_ORDERS_ASSIGN),
  requireLocationAccess,
  validateParams(technicianAssignmentParamsSchema),
  requireRepairOrderLocationAccess,
  validateBody(assignTechnicianSchema),
  assignTechnicianHandler,
);

//************************************************************** */
// Reassign Technician

router.post(
  "/repair-orders/:repairOrderId/reassign",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.REPAIR_ORDERS_ASSIGN),
  requireLocationAccess,
  validateParams(technicianAssignmentParamsSchema),
  requireRepairOrderLocationAccess,
  validateBody(reassignTechnicianSchema),
  reassignTechnicianHandler,
);

//************************************************************** */
// Remove Technician Assignment

router.post(
  "/repair-orders/:repairOrderId/remove",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.REPAIR_ORDERS_ASSIGN),
  requireLocationAccess,
  validateParams(technicianAssignmentParamsSchema),
  requireRepairOrderLocationAccess,
  validateBody(removeTechnicianAssignmentSchema),
  removeTechnicianAssignmentHandler,
);

//************************************************************** */

export default router;
