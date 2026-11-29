import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../auth/index.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../platform/errors/app-error.js";
import { ok } from "../../platform/http/api-response.js";
import { requireAuthorizedShopLocation } from "../locations/location-access.middleware.js";

async function requireLocalPart(request: AuthenticatedRequest) {
  const location = requireAuthorizedShopLocation(request);
  const partId = request.params.partId;
  if (typeof partId !== "string") throw new AppError(400, "Invalid part ID.");
  const part = await prisma.part.findFirst({
    where: { id: partId, organizationId: location.organizationId, shopLocationId: location.id },
    select: { partNumber: true },
  });
  if (!part) throw new AppError(404, "Part not found.", { code: "PART_NOT_FOUND" });
  return { location, part };
}

export async function requirePartLocationAccess(request: AuthenticatedRequest, _response: Response, next: NextFunction) {
  try { await requireLocalPart(request); } catch (error) { next(error); return; }
  next();
}

export async function listOtherShopAvailabilityHandler(request: AuthenticatedRequest, response: Response) {
  const { location, part } = await requireLocalPart(request);
  const shops = await prisma.shopLocation.findMany({
    where: { organizationId: location.organizationId, status: "ACTIVE", id: { not: location.id } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  const stock = await prisma.part.findMany({
    where: { organizationId: location.organizationId, shopLocationId: { in: shops.map(shop => shop.id) }, partNumber: part.partNumber, isActive: true, qtyOnHand: { gt: prisma.part.fields.qtyAllocated } },
    select: { shopLocationId: true },
  });
  const available = new Set(stock.map(item => item.shopLocationId));
  ok(response, shops.map(shop => ({ shopLocationId: shop.id, name: shop.name, inStock: available.has(shop.id) })));
}
