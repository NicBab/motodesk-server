import { prisma } from "../../config/prisma.js";

export async function findPersonalDashboard(
  organizationId: string,
  shopLocationId: string,
  membershipId: string,
  access: { time: boolean; repairs: boolean; schedule: boolean },
) {
  const employee = await prisma.employee.findFirst({
    where: { organizationId, membershipId, status: "ACTIVE" },
    select: { id: true, firstName: true, lastName: true },
  });
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [timeEntries, repairOrders, schedule] = await Promise.all([
    access.time && employee
      ? prisma.employeeTimeEntry.findMany({
          where: {
            organizationId,
            shopLocationId,
            employeeId: employee.id,
            OR: [{ clockInAt: { gte: since } }, { clockOutAt: null }],
          },
          select: {
            id: true,
            clockInAt: true,
            clockOutAt: true,
            status: true,
            workedMinutes: true,
          },
          orderBy: { clockInAt: "desc" },
        })
      : [],
    access.repairs
      ? prisma.repairOrder.findMany({
          where: {
            organizationId,
            shopLocationId,
            isActive: true,
            OR: [
              { primaryTechnicianMembershipId: membershipId },
              { serviceAdvisorMembershipId: membershipId },
              {
                technicianAssignments: {
                  some: {
                    organizationId,
                    technicianMembershipId: membershipId,
                    status: "ACTIVE",
                  },
                },
              },
            ],
          },
          select: {
            id: true,
            roNumber: true,
            status: true,
            promisedDate: true,
          },
          orderBy: { updatedAt: "desc" },
          take: 30,
        })
      : [],
    access.schedule && employee
      ? prisma.schedule.findMany({
          where: {
            organizationId,
            technicianEmployeeId: employee.id,
            repairOrder: { organizationId, shopLocationId },
            scheduledDate: { gte: new Date() },
            status: { notIn: ["COMPLETED", "CANCELLED", "MISSED"] },
          },
          select: {
            id: true,
            scheduledDate: true,
            status: true,
            repairOrder: { select: { id: true, roNumber: true } },
          },
          orderBy: { scheduledDate: "asc" },
          take: 15,
        })
      : [],
  ]);
  return {
    linked: Boolean(employee),
    timeEntries,
    repairOrders,
    schedule,
    access,
  };
}
