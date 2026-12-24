import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { after, describe, it } from "node:test";

import request from "supertest";

import {
  MembershipRole,
  MembershipStatus,
} from "../../../src/generated/prisma/client.js";

import { prisma } from "../../../src/config/prisma.js";
import { app } from "../../../src/app.js";

import { hashPassword } from "../../../src/modules/auth/security/password.service.js";

import { getPermissionsForRole } from "../../../src/modules/permissions/permission.utils.js";

import { createAuthenticatedAgent } from "../helpers/billing-authenticated-agent.js";

//************************************************************** */

const INVITED_USER_PASSWORD = "MotoDeskInvite123!";
const createdUserIds: string[] = [];

async function createRegisteredUser() {
  const user = await prisma.user.create({
    data: {
      email: `employee-linked-${randomUUID()}@example.com`,
      passwordHash: await hashPassword(INVITED_USER_PASSWORD),
      firstName: "Linked",
      lastName: "Employee",
      isActive: true,
      emailVerifiedAt: new Date(),
    },
  });

  createdUserIds.push(user.id);

  return user;
}

async function createUserAgent(email: string) {
  const agent = request.agent(app);

  const response = await agent.post("/api/v1/auth/login").send({
    email,
    password: INVITED_USER_PASSWORD,
  });

  assert.equal(response.status, 200, JSON.stringify(response.body));
  assert.equal(response.body.success, true);

  const header = response.headers["set-cookie"];

  const lines = Array.isArray(header)
    ? header.map(String)
    : typeof header === "string"
      ? [header]
      : [];

  const cookie = lines.find((line) =>
    line.startsWith("motodesk_access_token="),
  );

  assert.ok(cookie, "Expected client access cookie.");

  agent.set("Cookie", cookie.split(";")[0]!);

  return agent;
}

after(async () => {
  if (createdUserIds.length === 0) {
    return;
  }

  await prisma.auditLog.deleteMany({
    where: {
      actorUserId: { in: createdUserIds },
    },
  });

  await prisma.user.deleteMany({
    where: {
      id: { in: createdUserIds },
    },
  });
});

//************************************************************** */

describe("Employee membership invitation linkage", () => {
  it("links the accepted membership back to the employee in the invitation acceptance transaction", async () => {
    const {
      agent: ownerAgent,
      organizationId,
      membershipId: ownerMembershipId,
    } = await createAuthenticatedAgent();

    const user = await createRegisteredUser();

    const employeeResponse = await ownerAgent
      .post(`/api/v1/organizations/${organizationId}/employees`)
      .send({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: "TECHNICIAN",
        status: "ACTIVE",
        hourlyRate: 30,
        laborRate: 130,
      });

    assert.equal(
      employeeResponse.status,
      201,
      JSON.stringify(employeeResponse.body),
    );
    assert.equal(employeeResponse.body.success, true);

    const employee = employeeResponse.body.data;

    assert.equal(employee.email, user.email);
    assert.equal(employee.membershipId, null);

    const invitationResponse = await ownerAgent
      .post(`/api/v1/organizations/${organizationId}/membership-invitations`)
      .send({
        employeeId: employee.id,
        email: user.email,
        role: MembershipRole.TECHNICIAN,
      });

    assert.equal(
      invitationResponse.status,
      201,
      JSON.stringify(invitationResponse.body),
    );
    assert.equal(invitationResponse.body.success, true);

    const { invitation, token } = invitationResponse.body.data;

    assert.equal(invitation.organizationId, organizationId);
    assert.equal(invitation.email, user.email);
    assert.equal(invitation.role, MembershipRole.TECHNICIAN);
    assert.equal(typeof token, "string");
    assert.ok(token.length > 0);

    const before = await prisma.membershipInvitation.findUniqueOrThrow({
      where: { id: invitation.id },
    });

    assert.equal(before.employeeId, employee.id);
    assert.equal(before.acceptedAt, null);

    const invitedAgent = await createUserAgent(user.email);

    const acceptResponse = await invitedAgent
      .post("/api/v1/auth/accept-membership-invitation")
      .send({ token });

    assert.equal(
      acceptResponse.status,
      200,
      JSON.stringify(acceptResponse.body),
    );
    assert.equal(acceptResponse.body.success, true);

    const acceptedMembership = acceptResponse.body.data;

    assert.equal(acceptedMembership.organizationId, organizationId);
    assert.equal(acceptedMembership.userId, user.id);
    assert.equal(acceptedMembership.role, MembershipRole.TECHNICIAN);
    assert.equal(acceptedMembership.status, MembershipStatus.ACTIVE);

    const membership = await prisma.membership.findUniqueOrThrow({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId,
        },
      },
    });

    assert.equal(membership.id, acceptedMembership.id);
    assert.equal(membership.role, MembershipRole.TECHNICIAN);
    assert.equal(membership.status, MembershipStatus.ACTIVE);

    const defaultShop = await prisma.shopLocation.findFirstOrThrow({
      where: {
        organizationId,
        isDefault: true,
        status: "ACTIVE",
      },
    });

    const locationAssignments = await prisma.membershipLocation.findMany({
      where: { membershipId: membership.id },
    });

    assert.equal(locationAssignments.length, 1);
    assert.equal(locationAssignments[0]!.organizationId, organizationId);
    assert.equal(locationAssignments[0]!.shopLocationId, defaultShop.id);

    const linkedEmployee = await prisma.employee.findUniqueOrThrow({
      where: { id: employee.id },

      include: {
        membership: {
          include: {
            user: true,
          },
        },
      },
    });

    assert.equal(linkedEmployee.membershipId, membership.id);
    assert.ok(linkedEmployee.membership);
    assert.equal(linkedEmployee.membership.id, membership.id);
    assert.equal(linkedEmployee.membership.user.id, user.id);
    assert.equal(linkedEmployee.membership.user.email, user.email);

    const storedPermissions = await prisma.membershipPermission.findMany({
      where: {
        organizationId,
        membershipId: membership.id,
      },

      orderBy: {
        permission: "asc",
      },
    });

    assert.deepEqual(
      storedPermissions.map((item) => item.permission).sort(),
      [...getPermissionsForRole(MembershipRole.TECHNICIAN)].sort(),
    );

    assert.equal(
      storedPermissions.every(
        (item) => item.grantedByMembershipId === ownerMembershipId,
      ),
      true,
    );

    const after = await prisma.membershipInvitation.findUniqueOrThrow({
      where: { id: invitation.id },
    });

    assert.equal(after.employeeId, employee.id);
    assert.ok(after.acceptedAt);
    assert.equal(after.revokedAt, null);
  });

  it("rejects an employee invitation when the invitation email does not match the employee email", async () => {
    const { agent, organizationId } = await createAuthenticatedAgent();

    const suffix = randomUUID();

    const employeeResponse = await agent
      .post(`/api/v1/organizations/${organizationId}/employees`)
      .send({
        firstName: "Email",
        lastName: "Mismatch",
        email: `employee-${suffix}@example.com`,
        role: "SERVICE_ADVISOR",
      });

    assert.equal(
      employeeResponse.status,
      201,
      JSON.stringify(employeeResponse.body),
    );

    const employee = employeeResponse.body.data;

    const response = await agent
      .post(`/api/v1/organizations/${organizationId}/membership-invitations`)
      .send({
        employeeId: employee.id,
        email: `different-${suffix}@example.com`,
        role: MembershipRole.SERVICE_ADVISOR,
      });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.code, "EMPLOYEE_INVITATION_EMAIL_MISMATCH");

    assert.equal(
      await prisma.membershipInvitation.count({
        where: {
          organizationId,
          employeeId: employee.id,
        },
      }),
      0,
    );
  });

  it("rejects an employee invitation when the employee is already linked to a membership", async () => {
    const { agent, organizationId } = await createAuthenticatedAgent();

    const user = await createRegisteredUser();

    const membership = await prisma.membership.create({
      data: {
        organizationId,
        userId: user.id,
        role: MembershipRole.TECHNICIAN,
        status: MembershipStatus.ACTIVE,
      },
    });

    const employeeResponse = await agent
      .post(`/api/v1/organizations/${organizationId}/employees`)
      .send({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: "TECHNICIAN",
        membershipId: membership.id,
      });

    assert.equal(
      employeeResponse.status,
      201,
      JSON.stringify(employeeResponse.body),
    );

    const employee = employeeResponse.body.data;

    assert.equal(employee.membershipId, membership.id);

    const response = await agent
      .post(`/api/v1/organizations/${organizationId}/membership-invitations`)
      .send({
        employeeId: employee.id,
        email: user.email,
        role: MembershipRole.TECHNICIAN,
      });

    assert.equal(response.status, 409);
    assert.equal(response.body.success, false);
    assert.equal(response.body.code, "EMPLOYEE_MEMBERSHIP_ALREADY_LINKED");
  });
});

//************************************************************** */
it("persists invitation overrides, enforces active access, and serves personal dashboard data", async () => {
  const { agent: owner, organizationId } = await createAuthenticatedAgent();
  const { agent: otherOwner, organizationId: otherOrganizationId } =
    await createAuthenticatedAgent();
  const user = await createRegisteredUser();
  const employeeResponse = await owner
    .post(`/api/v1/organizations/${organizationId}/employees`)
    .send({
      firstName: "Permission",
      lastName: "Employee",
      email: user.email,
      role: "TECHNICIAN",
    });
  assert.equal(
    employeeResponse.status,
    201,
    JSON.stringify(employeeResponse.body),
  );
  const employeeId = employeeResponse.body.data.id;
  const accessUrl = `/api/v1/organizations/${organizationId}/employees/${employeeId}/access`;
  const profile = {
    role: "TECHNICIAN",
    membershipId: null,
    overrides: {
      "customers:view": "DENY",
      "parts:create": "ALLOW",
      "units:view": "ALLOW",
    },
  };
  const initial = await owner.get(accessUrl);
  assert.equal(initial.status, 200, JSON.stringify(initial.body));
  assert.deepEqual(initial.body.data.overrides, {});
  const saved = await owner.put(accessUrl).send(profile);
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.deepEqual(
    (await owner.get(accessUrl)).body.data.overrides,
    profile.overrides,
  );
  const forbidden = await owner
    .put(accessUrl)
    .send({ ...profile, overrides: { "billing:update": "ALLOW" } });
  assert.equal(forbidden.status, 403);
  assert.equal((await otherOwner.get(accessUrl)).status, 403);
  assert.equal(
    (
      await otherOwner.get(
        `/api/v1/organizations/${otherOrganizationId}/employees/${employeeId}/access`,
      )
    ).status,
    404,
  );
  const invitation = await owner
    .post(`/api/v1/organizations/${organizationId}/membership-invitations`)
    .send({ employeeId, email: user.email, role: "TECHNICIAN" });
  assert.equal(invitation.status, 201, JSON.stringify(invitation.body));
  assert.equal((await owner.get(accessUrl)).body.data.pending, true);
  const invited = await createUserAgent(user.email);
  const accepted = await invited
    .post("/api/v1/auth/accept-membership-invitation")
    .send({ token: invitation.body.data.token });
  assert.equal(accepted.status, 200, JSON.stringify(accepted.body));
  const membershipId = accepted.body.data.id;
  const active = await owner.get(accessUrl);
  assert.equal(active.status, 200, JSON.stringify(active.body));
  assert.equal(active.body.data.membershipId, membershipId);
  assert.deepEqual(active.body.data.overrides, profile.overrides);
  const rows = await prisma.membershipPermission.findMany({
    where: { organizationId, membershipId },
  });
  assert.ok(!rows.some((row) => row.permission === "customers:view"));
  assert.ok(rows.some((row) => row.permission === "parts:create"));
  const switchResponse = await invited
    .post("/api/v1/auth/switch-organization")
    .send({ organizationId });
  assert.equal(switchResponse.status, 200, JSON.stringify(switchResponse.body));
  const header = switchResponse.headers["set-cookie"];
  const cookies = Array.isArray(header) ? header : [String(header)];
  const cookie = cookies.find((line) =>
    line.startsWith("motodesk_access_token="),
  );
  assert.ok(cookie);
  invited.set("Cookie", cookie.split(";")[0]!);
  const shop = await prisma.shopLocation.findFirstOrThrow({
    where: { organizationId, isDefault: true },
  });
  invited.set("x-shop-location-id", shop.id);
  assert.equal((await invited.get(accessUrl)).status, 403);
  assert.equal(
    (await invited.put(accessUrl).send({ ...profile, membershipId })).status,
    403,
  );
  assert.equal(
    (await invited.get(`/api/v1/organizations/${organizationId}/employees`))
      .status,
    403,
  );
  assert.equal(
    (await invited.get(`/api/v1/organizations/${organizationId}/customers`))
      .status,
    403,
  );
  assert.equal(
    (
      await invited.get(
        `/api/v1/organizations/${organizationId}/reports/overview`,
      )
    ).status,
    403,
  );
  assert.equal(
    (await invited.get(`/api/v1/organizations/${organizationId}/dashboard`))
      .status,
    403,
  );
  const personal = await invited.get(
    `/api/v1/organizations/${organizationId}/dashboard/personal`,
  );
  assert.equal(personal.status, 200, JSON.stringify(personal.body));
  assert.equal(personal.body.linked, true);
  assert.ok(!("salesMtd" in personal.body));
  const directory = await invited.get(
    `/api/v1/organizations/${organizationId}/employees/directory`,
  );
  assert.equal(directory.status, 200, JSON.stringify(directory.body));
  assert.ok(!("hourlyRate" in directory.body.data[0]));
  assert.ok(!("membership" in directory.body.data[0]));
  const reset = await owner
    .put(accessUrl)
    .send({ role: "TECHNICIAN", membershipId, overrides: {} });
  assert.equal(reset.status, 200, JSON.stringify(reset.body));
  assert.equal(
    (await invited.get(`/api/v1/organizations/${organizationId}/customers`))
      .status,
    200,
  );
});
