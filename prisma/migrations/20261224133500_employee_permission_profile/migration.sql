ALTER TABLE "Employee" ADD COLUMN "permissionProfile" JSONB;

-- Dashboard is available to all existing users; POS remains available to
-- management, service advisors and parts staff. Owner access is implicit.
INSERT INTO "MembershipPermission" ("id", "organizationId", "membershipId", "permission", "createdAt", "updatedAt")
SELECT md5(m."id" || ':' || p.permission), m."organizationId", m."id", p.permission, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Membership" m
CROSS JOIN (VALUES ('dashboard:view'), ('pos:view'), ('pos:create'), ('pos:return')) p(permission)
WHERE m."role" <> 'OWNER'
  AND (p.permission = 'dashboard:view' OR m."role" IN ('ADMIN', 'MANAGER', 'SERVICE_ADVISOR', 'PARTS'))
ON CONFLICT ("membershipId", "permission") DO NOTHING;
