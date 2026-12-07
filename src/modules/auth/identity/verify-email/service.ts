import { AppError } from "../../../../platform/errors/app-error.js";

import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
} from "../../../audit/audit.constants.js";

import {
  createAuditLog,
} from "../../../audit/audit.service.js";

import { prisma } from "../../../../config/prisma.js";
import { hashToken } from "../../tokens/token.crypto.js";
import type { VerifyEmailInput } from "./schema.js";

export async function verifyEmail(input: VerifyEmailInput, userId: string): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const now = new Date();
    const consumed = await transaction.authToken.updateMany({
      where: {
        userId,
        tokenHash: hashToken(input.token),
        type: "EMAIL_VERIFICATION",
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });
    if (consumed.count !== 1) {
      throw new AppError(400, "Email verification token is invalid or expired.", {
        code: "EMAIL_VERIFICATION_TOKEN_INVALID",
      });
    }
    await transaction.user.update({
      where: { id: userId },
      data: { emailVerifiedAt: now },
    });
  });
  await createAuditLog({
    action: AUDIT_ACTIONS.AUTH_EMAIL_VERIFIED,
    entityType: AUDIT_ENTITY_TYPES.USER,
    entityId: userId,
    actor: { userId },
    metadata: { verificationCompleted: true },
  });
}
