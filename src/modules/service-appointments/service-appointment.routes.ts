import { requireLocationAccess } from "../locations/location-access.middleware.js";
import { requireServiceAppointmentLocationAccess } from "./service-appointment-location-access.middleware.js";
import { Router } from "express";

import { authenticateRequest } from "../auth/index.js";

import { requireOrganizationAccess } from "../organizations/index.js";

import { Permissions } from "../permissions/permission.constants.js";

import { requirePermissions } from "../permissions/permission.middleware.js";

import { initializeRequestContext } from "../../platform/request/request.middleware.js";

import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../platform/validation/index.js";

import {
  cancelServiceAppointmentHandler,
  checkInServiceAppointmentHandler,
  confirmServiceAppointmentHandler,
  convertServiceAppointmentToRepairOrderHandler,
  createServiceAppointmentHandler,
  getServiceAppointmentHandler,
  listServiceAppointmentsHandler,
} from "./service-appointment.controller.js";

import {
  cancelServiceAppointmentSchema,
  createServiceAppointmentSchema,
  listServiceAppointmentsQuerySchema,
  serviceAppointmentIdSchema,
} from "./service-appointment.schemas.js";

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
  requireLocationAccess,
  requirePermissions(Permissions.SCHEDULING_VIEW),
  validateQuery(listServiceAppointmentsQuerySchema),
  listServiceAppointmentsHandler,
);

//************************************************************** */

router.get(
  "/:appointmentId",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  requirePermissions(Permissions.SCHEDULING_VIEW),
  validateParams(serviceAppointmentIdSchema),
  requireServiceAppointmentLocationAccess,
  getServiceAppointmentHandler,
);

//************************************************************** */

router.post(
  "/",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  requirePermissions(Permissions.SCHEDULING_CREATE),
  validateBody(createServiceAppointmentSchema),
  createServiceAppointmentHandler,
);

//************************************************************** */

router.post(
  "/:appointmentId/confirm",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  requirePermissions(Permissions.SCHEDULING_UPDATE),
  validateParams(serviceAppointmentIdSchema),
  requireServiceAppointmentLocationAccess,
  confirmServiceAppointmentHandler,
);

//************************************************************** */

router.post(
  "/:appointmentId/check-in",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  requirePermissions(Permissions.SCHEDULING_UPDATE),
  validateParams(serviceAppointmentIdSchema),
  requireServiceAppointmentLocationAccess,
  checkInServiceAppointmentHandler,
);

//************************************************************** */

router.post(
  "/:appointmentId/cancel",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  requirePermissions(Permissions.SCHEDULING_DELETE),
  validateParams(serviceAppointmentIdSchema),
  requireServiceAppointmentLocationAccess,
  validateBody(cancelServiceAppointmentSchema),
  cancelServiceAppointmentHandler,
);

//************************************************************** */

router.post(
  "/:appointmentId/convert-to-repair-order",
  authenticateRequest,
  initializeRequestContext,
  requireOrganizationAccess,
  requireLocationAccess,
  requirePermissions(
    Permissions.SCHEDULING_UPDATE,
    Permissions.REPAIR_ORDERS_CREATE,
  ),
  validateParams(serviceAppointmentIdSchema),
  requireServiceAppointmentLocationAccess,
  convertServiceAppointmentToRepairOrderHandler,
);

//************************************************************** */

export default router;

//************************************************************** */
