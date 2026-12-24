import { Permissions } from "../permissions/permission.constants.js";
import { requirePermissions } from "../permissions/permission.middleware.js";
import { requireLocationAccess } from "../locations/location-access.middleware.js";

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
  createPosSaleHandler,
  createSaleReturnHandler,
  getSaleHandler,
  listSalesHandler,
} from "./sale.controller.js";

import {
  createPosSaleSchema,
  createSaleReturnSchema,
  listSalesQuerySchema,
  saleIdSchema,
} from "./sale.schemas.js";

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
  requirePermissions(Permissions.POS_CREATE),
  requireLocationAccess,
  validateBody(createPosSaleSchema),
  createPosSaleHandler,
);

//************************************************************** */

router.get(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.POS_VIEW),
  requireLocationAccess,
  validateQuery(listSalesQuerySchema),
  listSalesHandler,
);

//************************************************************** */

router.post(
  "/:saleId/returns",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.POS_RETURN),
  requireLocationAccess,
  validateParams(saleIdSchema),
  validateBody(createSaleReturnSchema),
  createSaleReturnHandler,
);

//************************************************************** */

router.get(
  "/:saleId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.POS_VIEW),
  requireLocationAccess,
  validateParams(saleIdSchema),
  getSaleHandler,
);

//************************************************************** */

export default router;

//************************************************************** */
