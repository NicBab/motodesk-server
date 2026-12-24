import type { AuthenticatedMembership } from "../auth/auth.types.js";
import { findMembershipPermissions } from "../permissions/permission.repository.js";
import { getEffectivePermissions } from "../permissions/permission.utils.js";
import {
  Permissions,
  type Permission,
} from "../permissions/permission.constants.js";
import { findPersonalDashboard } from "./employee-dashboard.repository.js";

export async function getPersonalDashboard(
  membership: AuthenticatedMembership,
  shopLocationId: string,
) {
  const stored = await findMembershipPermissions(
    membership.organizationId,
    membership.id,
  );
  const permissions = getEffectivePermissions(
    membership.role,
    stored.map((row) => row.permission as Permission),
  );
  return findPersonalDashboard(
    membership.organizationId,
    shopLocationId,
    membership.id,
    {
      time: permissions.includes(Permissions.TIME_CLOCK_VIEW),
      repairs: permissions.includes(Permissions.REPAIR_ORDERS_VIEW),
      schedule: permissions.includes(Permissions.SCHEDULING_VIEW),
    },
  );
}
