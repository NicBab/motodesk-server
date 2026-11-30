import { env } from "../../config/env.js";
import { sendEmail } from "./email.service.js";

type InvitationEmailInput = {
  invitation: { email: string; expiresAt: Date };
  token: string;
};

export async function deliverMembershipInvitation(
  result: InvitationEmailInput,
): Promise<"SENT" | "FAILED" | "SKIPPED"> {
  if (env.NODE_ENV === "test") return "SKIPPED";
  try {
    const url = new URL("/accept-invitation", env.CLIENT_URL);
    url.searchParams.set("token", result.token);
    const link = url.toString();
    const safeLink = link.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const expires = result.invitation.expiresAt.toISOString();
    await sendEmail({
      to: result.invitation.email,
      subject: "Your MotoDesk invitation",
      text: `You have been invited to join MotoDesk. Accept your invitation: ${link}\nExpires: ${expires}\nIf you were not expecting this invitation, ignore this email.`,
      html: `<p>You have been invited to join MotoDesk.</p><p><a href="${safeLink}">Accept your invitation</a></p><p>Expires: ${expires}</p><p>If you were not expecting this invitation, ignore this email.</p>`,
    });
    return "SENT";
  } catch {
    // The invitation already exists. Preserve the manual link fallback.
    return "FAILED";
  }
}
