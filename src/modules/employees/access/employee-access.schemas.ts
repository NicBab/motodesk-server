import { z } from "zod";
import { MembershipRole } from "../../../generated/prisma/client.js";
import { Permissions } from "../../permissions/permission.constants.js";

export const employeeAccessSchema = z
  .object({
    role: z.nativeEnum(MembershipRole),
    membershipId: z.string().nullable(),
    overrides: z.partialRecord(z.enum(Permissions), z.enum(["ALLOW", "DENY"])),
  })
  .strict();
export type EmployeeAccessInput = z.infer<typeof employeeAccessSchema>;
