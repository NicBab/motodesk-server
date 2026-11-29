import { requireLocationAccess } from "../locations/location-access.middleware.js";
import { requirePartLocationAccess, listOtherShopAvailabilityHandler } from "./part-location.middleware.js";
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
  archivePartHandler,
  createPartHandler,
  getPartHandler,
  listPartsHandler,
  updatePartHandler,
} from "./part.controller.js";

import {
  createPartSchema,
  listPartsQuerySchema,
  partIdSchema,
  updatePartSchema,
} from "./part.schemas.js";

import partInventoryRouter from "./part-inventory.routes.js";

import { listPartOrderDemandHandler } from "./part-order-demand.controller.js";

import { listPartOrderDemandQuerySchema } from "./part-order-demand.schemas.js";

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
  requireLocationAccess,
  validateBody(createPartSchema),
  createPartHandler,
);

//************************************************************** */

router.get(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  validateQuery(listPartsQuerySchema),
  listPartsHandler,
);

//************************************************************** */

router.get(
  "/order-demand",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  validateQuery(listPartOrderDemandQuerySchema),
  listPartOrderDemandHandler,
);

//************************************************************** */

router.use(
  "/:partId/inventory",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  requirePartLocationAccess,
  partInventoryRouter,
);

//************************************************************** */

router.get(
  "/:partId/availability",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  validateParams(partIdSchema),
  listOtherShopAvailabilityHandler,
);

router.get(
  "/:partId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  validateParams(partIdSchema),
  getPartHandler,
);

//************************************************************** */

router.patch(
  "/:partId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  validateParams(partIdSchema),
  validateBody(updatePartSchema),
  updatePartHandler,
);

//************************************************************** */

router.post(
  "/:partId/archive",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  validateParams(partIdSchema),
  archivePartHandler,
);

//************************************************************** */

export default router;
