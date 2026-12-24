import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../auth/index.js";
import { AppError } from "../../platform/errors/app-error.js";

export function requireManagement(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction,
) {
  const role = request.authenticatedMembership?.role;
  if (role !== "OWNER" && role !== "ADMIN" && role !== "MANAGER") {
    throw new AppError(403, "Management access is required.", {
      code: "MANAGEMENT_ACCESS_REQUIRED",
    });
  }
  next();
}
