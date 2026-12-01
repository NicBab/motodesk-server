import type { Response } from "express";
import { z } from "zod";
import { Prisma, SessionRevocationReason } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../platform/errors/app-error.js";
import { ok } from "../../platform/http/api-response.js";
import { requireValidatedBody } from "../../platform/validation/validated-request.js";
import type { PlatformAdminRequest } from "./platform-admin.middleware.js";

export const platformAccountActionSchema = z.object({
  action: z.enum(["REVOKE_SESSIONS", "SUSPEND", "REACTIVATE"]),
  confirmed: z.literal(true),
}).strict();

export async function platformAccountActionHandler(request: PlatformAdminRequest, response: Response): Promise<void> {
  const actor = request.authenticatedPlatformAdmin;
  const userId = request.params.userId;
  if (!actor || actor.role !== "SUPER_ADMIN") throw new AppError(403, "Super administrator access required.");
  if (typeof userId !== "string" || !userId.trim()) throw new AppError(400, "User ID required.");
  if (actor.userId === userId) throw new AppError(403, "You cannot manage your own account here.");
  const { action } = requireValidatedBody<z.infer<typeof platformAccountActionSchema>>(request);
  const result = await prisma.$transaction(async (tx) => {
    const grant = await tx.platformAdmin.findUnique({ where: { userId: actor.userId }, include: { user: true } });
    if (!grant?.isActive || grant.role !== "SUPER_ADMIN" || !grant.user.isActive || !grant.user.emailVerifiedAt) throw new AppError(403, "Super administrator access required.");
    const target = await tx.user.findUnique({ where: { id: userId }, select: { id: true, isActive: true } });
    if (!target) throw new AppError(404, "User not found.");
    if (await tx.platformAdmin.findUnique({ where: { userId } })) throw new AppError(403, "Platform administrator accounts cannot be managed here.");
    const isActive = action === "REVOKE_SESSIONS" ? target.isActive : action === "REACTIVATE";
    if (action !== "REVOKE_SESSIONS") await tx.user.update({ where: { id: userId }, data: { isActive } });
    const revoked = await tx.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date(), revokedReason: SessionRevocationReason.ADMIN_REVOKED } });
    await tx.auditLog.create({ data: { actorUserId: actor.userId, resourceType: "User", resourceId: userId, action: `platform.account.${action.toLowerCase()}`, metadata: { before: { isActive: target.isActive }, after: { isActive }, revokedSessionCount: revoked.count } } });
    return { id: userId, isActive, revokedSessionCount: revoked.count };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  ok(response, result);
}
