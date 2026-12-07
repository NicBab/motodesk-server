import type {
  Response,
} from "express";

import type { AuthenticatedRequest } from "../../auth.middleware.js";
import { AppError } from "../../../../platform/errors/app-error.js";

import { ok } from "../../../../platform/http/api-response.js";
import {
  requireValidatedBody,
} from "../../../../platform/validation/validated-request.js";

import type {
  VerifyEmailInput,
} from "./schema.js";

import {
  verifyEmail,
} from "./service.js";

//************************************************************** */

export async function verifyEmailHandler(
  request: AuthenticatedRequest,
  response: Response,
): Promise<void> {
  const input =
    requireValidatedBody<VerifyEmailInput>(
      request,
    );

  if (!request.authenticatedUser) {
    throw new AppError(401, "Authentication required.");
  }

  await verifyEmail(input, request.authenticatedUser.id);

  ok(response, {
    message:
      "Email verified successfully.",
  });
}