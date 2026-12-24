import { requireManagement } from "./management.middleware.js";
import { requirePermissions } from "./permission.middleware.js";
import { Permissions } from "./permission.constants.js";
import { Router } from "express";

import {
  authenticateRequest,
  requireRecentAuthentication,
} from "../auth/index.js";

import { initializeRequestContext } from "../../platform/request/request.middleware.js";

import { requireOrganizationAccess } from "../organizations/index.js";

import {
  validateBody,
  validateParams,
} from "../../platform/validation/index.js";

import { membershipIdSchema } from "../memberships/membership.schemas.js";

import { updateMembershipPermissionsSchema } from "./permission.schemas.js";

import {
  getMembershipPermissionsHandler,
  updateMembershipPermissionsHandler,
} from "./permission.controller.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

router.get(
  "/:membershipId/permissions",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireManagement,
  requirePermissions(Permissions.MEMBERSHIPS_VIEW),
  validateParams(membershipIdSchema),
  getMembershipPermissionsHandler,
);

//************************************************************** */

router.put(
  "/:membershipId/permissions",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireRecentAuthentication,
  validateParams(membershipIdSchema),
  validateBody(updateMembershipPermissionsSchema),
  updateMembershipPermissionsHandler,
);

//************************************************************** */

export default router;
