import { Permissions } from "../permissions/permission.constants.js";
import { requirePermissions } from "../permissions/permission.middleware.js";
import { Router } from "express";

import { authenticateRequest } from "../auth/index.js";

import { initializeRequestContext } from "../../platform/request/request.middleware.js";

import { requireOrganizationAccess } from "../organizations/index.js";

import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../platform/validation/index.js";

import {
  archiveCustomerHandler,
  createCustomerHandler,
  getCustomerHandler,
  listCustomersHandler,
  updateCustomerHandler,
  restoreCustomerHandler,
} from "./customer.controller.js";

import {
  createCustomerSchema,
  customerIdSchema,
  listCustomersQuerySchema,
  updateCustomerSchema,
} from "./customer.schemas.js";

//************************************************************** */

const router = Router({
  mergeParams: true,
});

//************************************************************** */

router.get(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.CUSTOMERS_VIEW),
  validateQuery(listCustomersQuerySchema),
  listCustomersHandler,
);

//************************************************************** */

router.get(
  "/:customerId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.CUSTOMERS_VIEW),
  validateParams(customerIdSchema),
  getCustomerHandler,
);

//************************************************************** */

router.post(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.CUSTOMERS_CREATE),
  validateBody(createCustomerSchema),
  createCustomerHandler,
);

//************************************************************** */

router.patch(
  "/:customerId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.CUSTOMERS_UPDATE),
  validateParams(customerIdSchema),
  validateBody(updateCustomerSchema),
  updateCustomerHandler,
);

//************************************************************** */

router.post(
  "/:customerId/archive",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.CUSTOMERS_DELETE),
  validateParams(customerIdSchema),
  archiveCustomerHandler,
);

//************************************************************** */

router.post(
  "/:customerId/restore",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.CUSTOMERS_UPDATE),
  validateParams(customerIdSchema),
  restoreCustomerHandler,
);

export default router;
