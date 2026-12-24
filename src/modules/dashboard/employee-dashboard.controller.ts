import type { Response } from "express";
import type { AuthenticatedRequest } from "../auth/index.js";
import { AppError } from "../../platform/errors/app-error.js";
import { requireAuthorizedShopLocation } from "../locations/location-access.middleware.js";
import { getPersonalDashboard } from "./employee-dashboard.service.js";

export async function getPersonalDashboardHandler(
  request: AuthenticatedRequest,
  response: Response,
) {
  if (!request.authenticatedMembership)
    throw new AppError(403, "Membership required.", {
      code: "ORGANIZATION_MEMBERSHIP_REQUIRED",
    });
  response.json(
    await getPersonalDashboard(
      request.authenticatedMembership,
      requireAuthorizedShopLocation(request).id,
    ),
  );
}
