import { prisma } from "../../../config/prisma.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { AppError } from "../../../platform/errors/app-error.js";
import { lockOrganizationUserCapacity } from "../../billing/billing-capacity.service.js";
import {
  defaultEmployeeRole,
  inferOverrides,
  readOverrides,
  resolveOverrides,
  samePermissions,
} from "./employee-access.policy.js";
import type { EmployeeAccessInput } from "./employee-access.schemas.js";

async function getAccess(
  tx: Prisma.TransactionClient,
  organizationId: string,
  employeeId: string,
) {
  const employee = await tx.employee.findFirst({
    where: { id: employeeId, organizationId },
    select: {
      id: true,
      role: true,
      membershipId: true,
      permissionProfile: true,
      status: true,
      membership: {
        select: {
          id: true,
          organizationId: true,
          role: true,
          permissions: { select: { permission: true } },
        },
      },
    },
  });
  if (
    !employee ||
    (employee.membership &&
      employee.membership.organizationId !== organizationId)
  ) {
    throw new AppError(404, "Employee not found.", {
      code: "EMPLOYEE_NOT_FOUND",
    });
  }
  const pending = employee.membership
    ? null
    : await tx.membershipInvitation.findFirst({
        where: {
          organizationId,
          employeeId,
          acceptedAt: null,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
        select: { role: true },
      });
  const profile = employee.permissionProfile;
  const saved =
    profile && typeof profile === "object" && !Array.isArray(profile)
      ? profile
      : null;
  const preferredRole =
    saved?.membershipId === null &&
    typeof saved.role === "string" &&
    ["ADMIN", "MANAGER", "SERVICE_ADVISOR", "TECHNICIAN", "PARTS"].includes(
      saved.role,
    )
      ? (saved.role as EmployeeAccessInput["role"])
      : defaultEmployeeRole(employee.role);
  const role = employee.membership?.role ?? pending?.role ?? preferredRole;
  let overrides =
    employee.membership || saved?.membershipId === null
      ? readOverrides(saved?.overrides)
      : {};
  if (employee.membership) {
    const stored = employee.membership.permissions.map(
      (item) => item.permission,
    );
    // The legacy membership API and role edits remain authoritative if changed elsewhere.
    if (
      saved?.role !== role ||
      saved?.membershipId !== employee.membershipId ||
      !samePermissions(resolveOverrides(role, overrides), stored)
    ) {
      overrides = inferOverrides(role, stored);
    }
  }
  return { employee, role, overrides, pending: Boolean(pending) };
}

export async function readEmployeeAccess(
  organizationId: string,
  employeeId: string,
) {
  const access = await getAccess(prisma, organizationId, employeeId);
  return {
    role: access.role,
    membershipId: access.employee.membershipId,
    overrides: access.overrides,
    pending: access.pending,
  };
}

export async function writeEmployeeAccess(
  organizationId: string,
  employeeId: string,
  actorId: string,
  input: EmployeeAccessInput,
) {
  return prisma.$transaction(async (tx) => {
    await lockOrganizationUserCapacity(tx, organizationId);
    const actor = await tx.membership.findFirst({
      where: { id: actorId, organizationId, role: "OWNER", status: "ACTIVE" },
      select: { id: true, userId: true },
    });
    if (!actor)
      throw new AppError(403, "Only the owner can edit permissions.", {
        code: "PERMISSION_MANAGEMENT_FORBIDDEN",
      });
    const access = await getAccess(tx, organizationId, employeeId);
    const membershipId = access.employee.membershipId;
    if (access.role === "OWNER" || input.role === "OWNER")
      throw new AppError(403, "Owner permissions cannot be changed.", {
        code: "OWNER_PROTECTED",
      });
    if (
      membershipId !== input.membershipId ||
      ((membershipId || access.pending) && input.role !== access.role)
    ) {
      throw new AppError(
        409,
        "Employee access changed. Refresh and try again.",
        { code: "EMPLOYEE_ACCESS_CHANGED" },
      );
    }
    const overrides = readOverrides(input.overrides);
    const role = input.role;
    await tx.employee.update({
      where: { id: employeeId, organizationId },
      data: { permissionProfile: { role, membershipId, overrides } },
    });
    if (membershipId) {
      await tx.membershipPermission.deleteMany({
        where: { organizationId, membershipId },
      });
      const permissions = resolveOverrides(role, overrides);
      if (permissions.length)
        await tx.membershipPermission.createMany({
          data: permissions.map((permission) => ({
            organizationId,
            membershipId,
            permission,
            grantedByMembershipId: actorId,
          })),
        });
    }
    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: actor.userId,
        action: "employee.permissions.updated",
        resourceType: "Employee",
        resourceId: employeeId,
        metadata: {
          before: access.overrides,
          after: overrides,
          membershipId,
          role,
        },
      },
    });
    return { role, membershipId, overrides, pending: access.pending };
  });
}
