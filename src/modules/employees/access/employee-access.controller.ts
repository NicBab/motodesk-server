import type { Response } from "express";
import type { AuthenticatedRequest } from "../../auth/index.js";
import { ok } from "../../../platform/http/api-response.js";
import {
  requireValidatedBody,
  requireValidatedParams,
} from "../../../platform/validation/validated-request.js";
import type { EmployeeIdInput } from "../employee.schemas.js";
import type { EmployeeAccessInput } from "./employee-access.schemas.js";
import {
  getEmployeeAccess,
  updateEmployeeAccess,
} from "./employee-access.service.js";

export async function getEmployeeAccessHandler(
  request: AuthenticatedRequest,
  response: Response,
) {
  const { employeeId } = requireValidatedParams<EmployeeIdInput>(request);
  ok(
    response,
    await getEmployeeAccess(request.authenticatedMembership, employeeId),
  );
}

export async function updateEmployeeAccessHandler(
  request: AuthenticatedRequest,
  response: Response,
) {
  const { employeeId } = requireValidatedParams<EmployeeIdInput>(request);
  const input = requireValidatedBody<EmployeeAccessInput>(request);
  ok(
    response,
    await updateEmployeeAccess(
      request.authenticatedMembership,
      employeeId,
      input,
    ),
  );
}
