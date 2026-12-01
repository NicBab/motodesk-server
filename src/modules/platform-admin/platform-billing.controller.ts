import type { Response } from "express";
import { ok } from "../../platform/http/api-response.js";
import { requireValidatedQuery } from "../../platform/validation/validated-request.js";
import type { PlatformAdminRequest } from "./platform-admin.middleware.js";
import type { PlatformOverviewQueryInput } from "./platform-admin.schemas.js";
import { getPlatformBilling } from "./platform-billing.service.js";

export async function getPlatformBillingHandler(request: PlatformAdminRequest, response: Response): Promise<void> {
  const query = requireValidatedQuery<PlatformOverviewQueryInput>(request);
  ok(response, await getPlatformBilling(query));
}
