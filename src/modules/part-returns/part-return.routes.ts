import { Permissions } from "../permissions/permission.constants.js";
import { requirePermissions } from "../permissions/permission.middleware.js";
import { requireLocationAccess } from "../locations/location-access.middleware.js";

import { Router } from "express";

import { requireOrganizationAccess } from "../organizations/organization.middleware.js";

import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../platform/validation/index.js";

import {
  archivePartReturnHandler,
  closePartReturnHandler,
  createPartReturnHandler,
  getPartReturnHandler,
  listPartReturnsHandler,
  shipPartReturnHandler,
  updatePartReturnCreditHandler,
  updatePartReturnHandler,
} from "./part-return.controller.js";

import {
  createPartReturnSchema,
  listPartReturnsQuerySchema,
  partReturnIdSchema,
  updatePartReturnCreditSchema,
  updatePartReturnSchema,
} from "./part-return.schemas.js";

//************************************************************** */

export const partReturnRouter = Router({
  mergeParams: true,
});

//************************************************************** */

partReturnRouter.use(requireOrganizationAccess, requireLocationAccess);

//************************************************************** */

partReturnRouter.get(
  "/",
  requirePermissions(Permissions.PARTS_VIEW),
  validateQuery(listPartReturnsQuerySchema),
  listPartReturnsHandler,
);

//************************************************************** */

partReturnRouter.post(
  "/",
  requirePermissions(Permissions.PARTS_RETURN),
  validateBody(createPartReturnSchema),
  createPartReturnHandler,
);

//************************************************************** */

partReturnRouter.get(
  "/:partReturnId",
  requirePermissions(Permissions.PARTS_VIEW),
  validateParams(partReturnIdSchema),
  getPartReturnHandler,
);

//************************************************************** */

partReturnRouter.patch(
  "/:partReturnId",
  requirePermissions(Permissions.PARTS_RETURN),
  validateParams(partReturnIdSchema),
  validateBody(updatePartReturnSchema),
  updatePartReturnHandler,
);

//************************************************************** */

partReturnRouter.post(
  "/:partReturnId/ship",
  requirePermissions(Permissions.PARTS_RETURN),
  validateParams(partReturnIdSchema),
  shipPartReturnHandler,
);

//************************************************************** */

partReturnRouter.post(
  "/:partReturnId/credit",
  requirePermissions(Permissions.PARTS_RETURN),
  validateParams(partReturnIdSchema),
  validateBody(updatePartReturnCreditSchema),
  updatePartReturnCreditHandler,
);

//************************************************************** */

partReturnRouter.post(
  "/:partReturnId/close",
  requirePermissions(Permissions.PARTS_RETURN),
  validateParams(partReturnIdSchema),
  closePartReturnHandler,
);

//************************************************************** */

partReturnRouter.post(
  "/:partReturnId/archive",
  requirePermissions(Permissions.PARTS_RETURN),
  validateParams(partReturnIdSchema),
  archivePartReturnHandler,
);

//************************************************************** */
