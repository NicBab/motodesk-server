
import type { NextFunction, Response } from "express";

import type { AuthenticatedRequest } from "../auth/index.js";

import { prisma } from "../../config/prisma.js";

import { AppError } from "../../platform/errors/app-error.js";

import { requireAuthorizedShopLocation } from "../locations/location-access.middleware.js";

//************************************************************** */

export async function requireServiceAppointmentLocationAccess(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const organizationId = request.params.organizationId;

    const appointmentId = request.params.appointmentId;

    if (
      typeof organizationId !== "string" ||
      !organizationId.trim()
    ) {
      throw new AppError(
        400,
        "A valid organization ID is required.",
        {
          code: "ORGANIZATION_ID_REQUIRED",
        },
      );
    }

    if (
      typeof appointmentId !== "string" ||
      !appointmentId.trim()
    ) {
      throw new AppError(
        400,
        "A valid appointment ID is required.",
        {
          code: "SERVICE_APPOINTMENT_ID_REQUIRED",
        },
      );
    }

    const shopLocation =
      requireAuthorizedShopLocation(request);

    const appointment = await prisma.serviceAppointment.findFirst({
      where: {
        id: appointmentId,
        organizationId,
        shopLocationId: shopLocation.id,
      },
      select: {
        id: true,
      },
    });

    if (!appointment) {
      throw new AppError(
        404,
        "Service appointment not found.",
        {
          code: "SERVICE_APPOINTMENT_NOT_FOUND",
        },
      );
    }
  } catch (error) {
    next(error);
    return;
  }

  next();
}

//************************************************************** */
