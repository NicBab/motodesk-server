import { z } from "zod";

//************************************************************** */

export const verifyEmailSchema = z.object({
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the six-digit verification code."),
});

//************************************************************** */

export type VerifyEmailInput =
  z.infer<typeof verifyEmailSchema>;