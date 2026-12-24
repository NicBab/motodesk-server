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
  createPurchaseOrderHandler,
  getPurchaseOrderHandler,
  listPurchaseOrdersHandler,
  updatePurchaseOrderHandler,
  orderPurchaseOrderHandler,
  receivePurchaseOrderHandler,
  cancelPurchaseOrderHandler,
} from "./purchase-order.controller.js";

import {
  createPurchaseOrderSchema,
  listPurchaseOrdersQuerySchema,
  purchaseOrderIdSchema,
  updatePurchaseOrderSchema,
  receivePurchaseOrderSchema,
  cancelPurchaseOrderSchema,
} from "./purchase-order.schemas.js";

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
  requirePermissions(Permissions.PURCHASE_ORDERS_CREATE),
  requireLocationAccess,
  validateBody(createPurchaseOrderSchema),
  createPurchaseOrderHandler,
);

//************************************************************** */

router.get(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.PURCHASE_ORDERS_VIEW),
  requireLocationAccess,
  validateQuery(listPurchaseOrdersQuerySchema),
  listPurchaseOrdersHandler,
);

//************************************************************** */

router.get(
  "/:purchaseOrderId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.PURCHASE_ORDERS_VIEW),
  requireLocationAccess,
  validateParams(purchaseOrderIdSchema),
  getPurchaseOrderHandler,
);

//************************************************************** */

router.patch(
  "/:purchaseOrderId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.PURCHASE_ORDERS_UPDATE),
  requireLocationAccess,
  validateParams(purchaseOrderIdSchema),
  validateBody(updatePurchaseOrderSchema),
  updatePurchaseOrderHandler,
);

//************************************************************** */

router.post(
  "/:purchaseOrderId/order",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.PURCHASE_ORDERS_APPROVE),
  requireLocationAccess,
  validateParams(purchaseOrderIdSchema),
  orderPurchaseOrderHandler,
);

//************************************************************** */

router.post(
  "/:purchaseOrderId/receive",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.PURCHASE_ORDERS_RECEIVE),
  requireLocationAccess,
  validateParams(purchaseOrderIdSchema),
  validateBody(receivePurchaseOrderSchema),
  receivePurchaseOrderHandler,
);

//************************************************************** */

router.post(
  "/:purchaseOrderId/cancel",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requirePermissions(Permissions.PURCHASE_ORDERS_DELETE),
  requireLocationAccess,
  validateParams(purchaseOrderIdSchema),
  validateBody(cancelPurchaseOrderSchema),
  cancelPurchaseOrderHandler,
);

export default router;
