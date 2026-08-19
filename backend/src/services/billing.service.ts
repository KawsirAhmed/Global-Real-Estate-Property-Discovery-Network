import prisma from '../lib/prisma';
import { NotificationType } from '@prisma/client';
import notificationService from './notification.service';

export class BillingService {
  /**
   * Generate monthly invoices for all active tenants with assigned flats.
   * Called by cron on the 1st of every month.
   */
  async generateMonthlyInvoices(month?: number, year?: number) {
    const now = new Date();
    const targetMonth = month || now.getMonth() + 1; // 1-12
    const targetYear = year || now.getFullYear();

    // Get all active tenants with assigned flats
    const tenants = await prisma.tenant.findMany({
      where: {
        isActive: true,
        flatId: { not: null },
      },
      include: {
        flat: true,
        user: { select: { id: true, name: true } },
      },
    });

    const results = {
      generated: 0,
      skipped: 0,
      errors: 0,
      invoices: [] as any[],
    };

    for (const tenant of tenants) {
      try {
        if (!tenant.flat) {
          results.skipped++;
          continue;
        }

        // Check if invoice already exists for this month/year
        const existing = await prisma.invoice.findUnique({
          where: {
            tenantId_month_year: {
              tenantId: tenant.id,
              month: targetMonth,
              year: targetYear,
            },
          },
        });

        if (existing) {
          results.skipped++;
          continue;
        }

        // Calculate previous outstanding dues
        const previousDues = await this.calculateOutstandingDues(tenant.id);

        // Calculate total from 8 fee heads
        const flat = tenant.flat;
        const totalAmount =
          flat.baseRent +
          flat.electricityRate +
          flat.waterBill +
          flat.gasBill +
          flat.garbageFee +
          flat.serviceCharge +
          flat.garageFee +
          previousDues;

        // Generate invoice number: INV-YYYY-MM-NNNN
        const invoiceCount = await prisma.invoice.count();
        const invoiceNumber = `INV-${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(invoiceCount + results.generated + 1).padStart(4, '0')}`;

        // Due date: 10th of the invoice month
        const dueDate = new Date(targetYear, targetMonth - 1, 10);

        const invoice = await prisma.invoice.create({
          data: {
            invoiceNumber,
            tenantId: tenant.id,
            flatId: flat.id,
            month: targetMonth,
            year: targetYear,
            baseRent: flat.baseRent,
            electricityBill: flat.electricityRate,
            waterBill: flat.waterBill,
            gasBill: flat.gasBill,
            garbageFee: flat.garbageFee,
            serviceCharge: flat.serviceCharge,
            garageFee: flat.garageFee,
            previousDues,
            totalAmount,
            paidAmount: 0,
            status: 'UNPAID',
            dueDate,
          },
        });

        // Send notification to tenant
        await notificationService.create({
          userId: tenant.user.id,
          title: 'New Invoice Generated',
          message: `Your invoice ${invoiceNumber} for ${this.getMonthName(targetMonth)} ${targetYear} has been generated. Total amount: ৳${totalAmount.toLocaleString()}`,
          type: NotificationType.INVOICE_CREATED,
          referenceId: invoice.id,
          referenceType: 'invoice',
        });

        results.generated++;
        results.invoices.push(invoice);
      } catch (error) {
        console.error(`[Billing] Error generating invoice for tenant ${tenant.id}:`, error);
        results.errors++;
      }
    }

    return results;
  }

  /**
   * Calculate total outstanding dues from previous unpaid/partial invoices.
   */
  async calculateOutstandingDues(tenantId: number): Promise<number> {
    const unpaidInvoices = await prisma.invoice.findMany({
      where: {
        tenantId,
        status: { in: ['UNPAID', 'PARTIAL', 'OVERDUE'] },
      },
    });

    return unpaidInvoices.reduce((total, inv) => {
      return total + (inv.totalAmount - inv.paidAmount);
    }, 0);
  }

  /**
   * Mark overdue invoices — called daily or as needed.
   */
  async markOverdueInvoices() {
    const now = new Date();
    const overdueInvoices = await prisma.invoice.findMany({
      where: {
        status: { in: ['UNPAID', 'PARTIAL'] },
        dueDate: { lt: now },
      },
      include: {
        tenant: {
          include: { user: { select: { id: true } } },
        },
      },
    });

    for (const invoice of overdueInvoices) {
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { status: 'OVERDUE' },
      });

      // Notify tenant
      await notificationService.create({
        userId: invoice.tenant.user.id,
        title: 'Invoice Overdue',
        message: `Your invoice ${invoice.invoiceNumber} is overdue. Outstanding amount: ৳${(invoice.totalAmount - invoice.paidAmount).toLocaleString()}`,
        type: NotificationType.PAYMENT_OVERDUE,
        referenceId: invoice.id,
        referenceType: 'invoice',
      });
    }

    return { markedOverdue: overdueInvoices.length };
  }

  private getMonthName(month: number): string {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    return months[month - 1] || 'Unknown';
  }
}

export const billingService = new BillingService();
export default billingService;
