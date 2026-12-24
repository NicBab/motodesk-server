import { getPersonalDashboardHandler } from "./employee-dashboard.controller.js";
import { requireManagement } from "../permissions/management.middleware.js";
import { requireLocationAccess } from "../locations/location-access.middleware.js";
import { Router } from "express";

import { authenticateRequest } from "../auth/index.js";

import { requireOrganizationAccess } from "../organizations/index.js";

import { Permissions } from "../permissions/permission.constants.js";

import { requirePermissions } from "../permissions/permission.middleware.js";

import { initializeRequestContext } from "../../platform/request/request.middleware.js";

import { getDashboardOverviewHandler } from "./dashboard.controller.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

router.get(
  "/personal",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.DASHBOARD_VIEW),
  requireLocationAccess,
  getPersonalDashboardHandler,
);

router.get(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireManagement,
  requirePermissions(Permissions.REPORTS_VIEW, Permissions.DASHBOARD_VIEW),
  requireLocationAccess,
  getDashboardOverviewHandler,
);

//************************************************************** */

export default router;

//************************************************************** */
