import { Permissions } from "../permissions/permission.constants.js";
import { requirePermissions } from "../permissions/permission.middleware.js";
import { Router } from "express";

import { authenticateRequest } from "../auth/index.js";

import { requireOrganizationAccess } from "../organizations/index.js";

import { initializeRequestContext } from "../../platform/request/request.middleware.js";

import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../platform/validation/index.js";

import {
  createVehicleSchema,
  listVehiclesQuerySchema,
  updateVehicleSchema,
  vehicleIdSchema,
} from "./vehicle.schemas.js";

import {
  archiveVehicleHandler,
  createVehicleHandler,
  getVehicleHandler,
  listVehiclesHandler,
  updateVehicleHandler,
  restoreVehicleHandler,
} from "./vehicle.controller.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

router.post(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.UNITS_CREATE),
  validateBody(createVehicleSchema),
  createVehicleHandler,
);

//************************************************************** */

router.get(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.UNITS_VIEW),
  validateQuery(listVehiclesQuerySchema),
  listVehiclesHandler,
);

//************************************************************** */

router.get(
  "/:vehicleId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.UNITS_VIEW),
  validateParams(vehicleIdSchema),
  getVehicleHandler,
);

//************************************************************** */

router.patch(
  "/:vehicleId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.UNITS_UPDATE),
  validateParams(vehicleIdSchema),
  validateBody(updateVehicleSchema),
  updateVehicleHandler,
);

//************************************************************** */

router.post(
  "/:vehicleId/archive",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.UNITS_DELETE),
  validateParams(vehicleIdSchema),
  archiveVehicleHandler,
);

//************************************************************** */

router.post(
  "/:vehicleId/restore",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.UNITS_UPDATE),
  validateParams(vehicleIdSchema),
  restoreVehicleHandler,
);

//************************************************************** */

export default router;
