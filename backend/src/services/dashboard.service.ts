import prisma from '../lib/prisma';

export class DashboardService {
  /**
   * Get Owner/Manager dashboard statistics
   */
  async getAdminDashboard() {
    const [
      totalFlats,
      occupiedFlats,
      vacantFlats,
      toLet,
      totalTenants,
      activeTenants,
      totalBuildings,
      currentMonthInvoices,
      overdueInvoices,
      pendingTickets,
      totalEmployees,
    ] = await Promise.all([
      prisma.flat.count(),
      prisma.flat.count({ where: { status: 'OCCUPIED' } }),
      prisma.flat.count({ where: { status: 'VACANT' } }),
      prisma.flat.count({ where: { status: 'TO_LET' } }),
      prisma.tenant.count(),
      prisma.tenant.count({ where: { isActive: true } }),
      prisma.building.count(),
      prisma.invoice.findMany({
        where: {
          month: new Date().getMonth() + 1,
          year: new Date().getFullYear(),
        },
      }),
      prisma.invoice.count({ where: { status: 'OVERDUE' } }),
      prisma.maintenanceTicket.count({
        where: { status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] } },
      }),
      prisma.employee.count({ where: { isActive: true } }),
    ]);

    const monthlyIncome = currentMonthInvoices.reduce((sum, inv) => sum + inv.paidAmount, 0);
    const outstandingDues = currentMonthInvoices.reduce(
      (sum, inv) => sum + (inv.totalAmount - inv.paidAmount),
      0
    );
    const totalMonthlyBilled = currentMonthInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

    // Recent payments
    const recentPayments = await prisma.payment.findMany({
      where: { status: 'SUCCESS' },
      include: {
        tenant: { include: { user: { select: { name: true } } } },
        invoice: { select: { invoiceNumber: true, flatId: true } },
      },
      orderBy: { paidAt: 'desc' },
      take: 5,
    });

    // Revenue by month (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const revenueData = await prisma.payment.groupBy({
      by: ['createdAt'],
      where: {
        status: 'SUCCESS',
        createdAt: { gte: sixMonthsAgo },
      },
      _sum: { amount: true },
    });

    // Pending dues list
    const pendingDues = await prisma.invoice.findMany({
      where: { status: { in: ['UNPAID', 'PARTIAL', 'OVERDUE'] } },
      include: {
        tenant: { include: { user: { select: { name: true } } } },
        flat: { select: { flatNumber: true, building: { select: { name: true } } } },
      },
      orderBy: { dueDate: 'asc' },
      take: 10,
    });

    return {
      kpi: {
        totalFlats,
        occupiedFlats,
        vacantFlats,
        toLet,
        totalBuildings,
        totalTenants,
        activeTenants,
        monthlyIncome,
        outstandingDues,
        totalMonthlyBilled,
        overdueInvoices,
        pendingTickets,
        totalEmployees,
      },
      recentPayments,
      pendingDues,
      revenueData,
    };
  }

  /**
   * Get Tenant dashboard statistics
   */
  async getTenantDashboard(userId: number) {
    const tenant = await prisma.tenant.findFirst({
      where: { userId },
      include: {
        flat: { include: { building: { select: { name: true } } } },
      },
    });

    if (!tenant) throw new Error('Tenant profile not found');

    const [currentInvoice, recentPayments, activeTickets, totalPaid] = await Promise.all([
      prisma.invoice.findFirst({
        where: { tenantId: tenant.id },
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
      }),
      prisma.payment.findMany({
        where: { tenantId: tenant.id, status: 'SUCCESS' },
        include: { invoice: { select: { invoiceNumber: true, month: true, year: true } } },
        orderBy: { paidAt: 'desc' },
        take: 5,
      }),
      prisma.maintenanceTicket.findMany({
        where: {
          tenantId: tenant.id,
          status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.payment.aggregate({
        where: { tenantId: tenant.id, status: 'SUCCESS' },
        _sum: { amount: true },
      }),
    ]);

    const outstandingDues = await prisma.invoice.aggregate({
      where: {
        tenantId: tenant.id,
        status: { in: ['UNPAID', 'PARTIAL', 'OVERDUE'] },
      },
      _sum: { totalAmount: true },
    });

    const paidSum = await prisma.invoice.aggregate({
      where: {
        tenantId: tenant.id,
        status: { in: ['UNPAID', 'PARTIAL', 'OVERDUE'] },
      },
      _sum: { paidAmount: true },
    });

    return {
      tenant: {
        ...tenant,
        flat: tenant.flat,
      },
      currentInvoice,
      recentPayments,
      activeTickets,
      totalPaid: totalPaid._sum.amount || 0,
      outstandingDues: (outstandingDues._sum.totalAmount || 0) - (paidSum._sum.paidAmount || 0),
    };
  }

  /**
   * Get Worker dashboard statistics
   */
  async getWorkerDashboard(userId: number) {
    const [assignedTasks, completedToday, totalCompleted] = await Promise.all([
      prisma.maintenanceTicket.findMany({
        where: {
          assignedWorkerId: userId,
          status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
        },
        include: {
          flat: { select: { flatNumber: true, building: { select: { name: true } } } },
          tenant: { include: { user: { select: { name: true, phone: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.maintenanceTicket.count({
        where: {
          assignedWorkerId: userId,
          status: 'RESOLVED',
          resolvedAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      }),
      prisma.maintenanceTicket.count({
        where: { assignedWorkerId: userId, status: { in: ['RESOLVED', 'CLOSED'] } },
      }),
    ]);

    // Today's work log
    const todayLog = await prisma.workLog.findMany({
      where: {
        employee: { userId },
        date: new Date(new Date().toISOString().split('T')[0]),
      },
    });

    return {
      assignedTasks,
      completedToday,
      totalCompleted,
      todayLog,
    };
  }
}

export const dashboardService = new DashboardService();
export default dashboardService;
