import { AppError } from "../../platform/errors/app-error.js";

import {
  archivePartRecord,
  createPartRecord,
  findPartById,
  findPartByPartNumber,
  findPartsByOrganization,
  updatePartRecord,
} from "./part.repository.js";

import type {
  CreatePartInput,
  ListPartsQueryInput,
  UpdatePartInput,
} from "./part.schemas.js";

//************************************************************** */

export async function createPart(
  organizationId: string,
  shopLocationId: string,
  membershipId: string | null,
  input: CreatePartInput,
) {
  const existingPart =
    await findPartByPartNumber(
      organizationId,
      shopLocationId,
      input.partNumber,
    );

  if (existingPart) {
    throw new AppError(
      409,
      "A part with this part number already exists.",
      {
        code: "PART_NUMBER_TAKEN",
      },
    );
  }

  return createPartRecord(
    organizationId,
      shopLocationId,
    input,
    membershipId,
  );
}

//************************************************************** */

export async function getPartById(
  organizationId: string,
  shopLocationId: string,
  partId: string,
) {
  const part =
    await findPartById(
      organizationId,
      partId,
      shopLocationId,
    );

  if (!part) {
    throw new AppError(
      404,
      "Part not found.",
      {
        code: "PART_NOT_FOUND",
      },
    );
  }

  return part;
}

//************************************************************** */

export async function listParts(
  organizationId: string,
  shopLocationId: string,
  query: ListPartsQueryInput,
) {
  return findPartsByOrganization(
    organizationId,
      shopLocationId,
    query,
  );
}

//************************************************************** */

export async function updatePart(
  organizationId: string,
  shopLocationId: string,
  partId: string,
  input: UpdatePartInput,
) {
  const existingPart =
    await findPartById(
      organizationId,
      partId,
      shopLocationId,
    );

  if (!existingPart) {
    throw new AppError(
      404,
      "Part not found.",
      {
        code: "PART_NOT_FOUND",
      },
    );
  }

  if (
    input.partNumber !== undefined &&
    input.partNumber !==
      existingPart.partNumber
  ) {
    const duplicatePart =
      await findPartByPartNumber(
        organizationId,
      shopLocationId,
        input.partNumber,
      );

    if (duplicatePart) {
      throw new AppError(
        409,
        "A part with this part number already exists.",
        {
          code: "PART_NUMBER_TAKEN",
        },
      );
    }
  }

  await updatePartRecord(
    organizationId,
      shopLocationId,
    partId,
    input,
  );

  return getPartById(
    organizationId,
      shopLocationId,
    partId,
  );
}

//************************************************************** */

export async function archivePart(
  organizationId: string,
  shopLocationId: string,
  partId: string,
) {
  const existingPart =
    await findPartById(
      organizationId,
      partId,
      shopLocationId,
    );

  if (!existingPart) {
    throw new AppError(
      404,
      "Part not found.",
      {
        code: "PART_NOT_FOUND",
      },
    );
  }

  if (!existingPart.isActive) {
    throw new AppError(
      400,
      "Part is already archived.",
      {
        code: "PART_ALREADY_ARCHIVED",
      },
    );
  }

  await archivePartRecord(
    organizationId,
      shopLocationId,
    partId,
  );

  return getPartById(
    organizationId,
      shopLocationId,
    partId,
  );
}