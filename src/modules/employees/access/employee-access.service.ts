import { AppError } from "../../../platform/errors/app-error.js";
import type { AuthenticatedMembership } from "../../auth/auth.types.js";
import { ownerOnly } from "./employee-access.policy.js";
import {
  readEmployeeAccess,
  writeEmployeeAccess,
} from "./employee-access.repository.js";
import type { EmployeeAccessInput } from "./employee-access.schemas.js";

function requireOwner(actor: AuthenticatedMembership | null | undefined) {
  if (!actor || actor.role !== "OWNER" || actor.status !== "ACTIVE") {
    throw new AppError(403, "Only the owner can manage custom permissions.", {
      code: "PERMISSION_MANAGEMENT_FORBIDDEN",
    });
  }
  return actor;
}

export function getEmployeeAccess(
  actor: AuthenticatedMembership | null | undefined,
  employeeId: string,
) {
  return readEmployeeAccess(requireOwner(actor).organizationId, employeeId);
}

export function updateEmployeeAccess(
  actor: AuthenticatedMembership | null | undefined,
  employeeId: string,
  input: EmployeeAccessInput,
) {
  const owner = requireOwner(actor);
  for (const permission of ownerOnly) {
    if (input.overrides[permission])
      throw new AppError(403, "Owner-only permission cannot be delegated.", {
        code: "OWNER_ONLY_PERMISSION",
      });
  }
  return writeEmployeeAccess(owner.organizationId, employeeId, owner.id, input);
}
