import {
  Permissions,
  type Permission,
} from "../../permissions/permission.constants.js";
import { getPermissionsForRole } from "../../permissions/permission.utils.js";
import type { MembershipRole } from "../../../generated/prisma/client.js";

export type Overrides = Partial<Record<Permission, "ALLOW" | "DENY">>;
export const ownerOnly = new Set<Permission>([
  Permissions.BILLING_UPDATE,
  Permissions.ORGANIZATION_DELETE,
]);
const known = new Set<string>(Object.values(Permissions));

export function readOverrides(value: unknown): Overrides {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      ([key, mode]) =>
        known.has(key) &&
        !ownerOnly.has(key as Permission) &&
        (mode === "ALLOW" || mode === "DENY"),
    ),
  ) as Overrides;
}

export function resolveOverrides(
  role: MembershipRole,
  overrides: Overrides,
): Permission[] {
  if (role === "OWNER") return getPermissionsForRole(role);
  const result = new Set(
    getPermissionsForRole(role).filter(
      (permission) => !ownerOnly.has(permission),
    ),
  );
  for (const [key, mode] of Object.entries(readOverrides(overrides))) {
    const permission = key as Permission;
    if (mode === "ALLOW") result.add(permission);
    else result.delete(permission);
  }
  return [...result].sort();
}

export function inferOverrides(
  role: MembershipRole,
  stored: readonly string[],
): Overrides {
  const defaults = new Set(getPermissionsForRole(role));
  const actual = new Set(stored);
  const overrides: Overrides = {};
  for (const permission of Object.values(Permissions)) {
    if (
      !ownerOnly.has(permission) &&
      defaults.has(permission) !== actual.has(permission)
    ) {
      overrides[permission] = actual.has(permission) ? "ALLOW" : "DENY";
    }
  }
  return overrides;
}

export function samePermissions(
  left: readonly string[],
  right: readonly string[],
) {
  return (
    [...new Set(left)].sort().join("|") === [...new Set(right)].sort().join("|")
  );
}

export function defaultEmployeeRole(role: string): MembershipRole {
  if (role === "SHOP_MANAGER") return "MANAGER";
  if (role === "PARTS_SPECIALIST") return "PARTS";
  if (role === "SERVICE_ADVISOR" || role === "CASHIER")
    return "SERVICE_ADVISOR";
  return "TECHNICIAN";
}
