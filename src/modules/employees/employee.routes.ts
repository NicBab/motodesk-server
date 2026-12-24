import { requireManagement } from "../permissions/management.middleware.js";
import { requireRecentAuthentication } from "../auth/recent-authentication.middleware.js";
import { requirePermissions } from "../permissions/permission.middleware.js";
import { Permissions } from "../permissions/permission.constants.js";
import {
  getEmployeeAccessHandler,
  updateEmployeeAccessHandler,
} from "./access/employee-access.controller.js";
import { employeeAccessSchema } from "./access/employee-access.schemas.js";
import { listEmployeeDirectoryHandler } from "./employee.controller.js";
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
  createEmployeeHandler,
  deactivateEmployeeHandler,
  getEmployeeHandler,
  listEmployeesHandler,
  restoreEmployeeHandler,
  updateEmployeeHandler,
} from "./employee.controller.js";

import {
  createEmployeeSchema,
  employeeIdSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
} from "./employee.schemas.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

router.get(
  "/directory",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  validateQuery(listEmployeesQuerySchema),
  listEmployeeDirectoryHandler,
);
router.get(
  "/:employeeId/access",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  validateParams(employeeIdSchema),
  getEmployeeAccessHandler,
);
router.put(
  "/:employeeId/access",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireRecentAuthentication,
  validateParams(employeeIdSchema),
  validateBody(employeeAccessSchema),
  updateEmployeeAccessHandler,
);

router.post(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireManagement,
  requirePermissions(Permissions.MEMBERSHIPS_CREATE),
  validateBody(createEmployeeSchema),
  createEmployeeHandler,
);

//************************************************************** */

router.get(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireManagement,
  requirePermissions(Permissions.MEMBERSHIPS_VIEW),
  validateQuery(listEmployeesQuerySchema),
  listEmployeesHandler,
);

//************************************************************** */

router.get(
  "/:employeeId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireManagement,
  requirePermissions(Permissions.MEMBERSHIPS_VIEW),
  validateParams(employeeIdSchema),
  getEmployeeHandler,
);

//************************************************************** */

router.patch(
  "/:employeeId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireManagement,
  requirePermissions(Permissions.MEMBERSHIPS_UPDATE),
  validateParams(employeeIdSchema),
  validateBody(updateEmployeeSchema),
  updateEmployeeHandler,
);

//************************************************************** */

router.post(
  "/:employeeId/deactivate",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireManagement,
  requirePermissions(Permissions.MEMBERSHIPS_UPDATE),
  validateParams(employeeIdSchema),
  deactivateEmployeeHandler,
);

//************************************************************** */

router.post(
  "/:employeeId/restore",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireManagement,
  requirePermissions(Permissions.MEMBERSHIPS_UPDATE),
  validateParams(employeeIdSchema),
  restoreEmployeeHandler,
);

//************************************************************** */

export default router;

//************************************************************** */
