import { requireManagement } from "../permissions/management.middleware.js";
import { Router } from "express";

import { authenticateRequest } from "../auth/index.js";

import { requireOrganizationAccess } from "../organizations/index.js";

import { Permissions } from "../permissions/permission.constants.js";

import { requirePermissions } from "../permissions/permission.middleware.js";

import { initializeRequestContext } from "../../platform/request/request.middleware.js";

import { validateQuery } from "../../platform/validation/index.js";

import { requireLocationAccess } from "../locations/location-access.middleware.js";

import {
  getExecutiveReportHandler,
  getReportOverviewHandler,
} from "./report.controller.js";

import { reportOverviewQuerySchema } from "./report.schemas.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

router.get(
  "/overview",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireManagement,
  requirePermissions(Permissions.REPORTS_VIEW),
  requireLocationAccess,
  validateQuery(reportOverviewQuerySchema),
  getReportOverviewHandler,
);

//************************************************************** */

router.get(
  "/executive",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireManagement,
  requirePermissions(Permissions.REPORTS_VIEW, Permissions.REPORTS_EXECUTIVE),
  validateQuery(reportOverviewQuerySchema),
  getExecutiveReportHandler,
);

export default router;

//************************************************************** */
