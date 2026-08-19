import { PaymentStatus, PaymentMethod, NotificationType } from '@prisma/client';
import prisma from '../lib/prisma';
import notificationService from './notification.service';

export interface MockPaymentRequest {
  invoiceId: number;
  tenantId: number;
  amount: number;
  method: PaymentMethod;
  phoneNumber?: string;
}

/**
 * Mock Payment Service
 * Simulates bKash/Nagad/Rocket payment flows without real API credentials.
 * 
 * State Machine:
 *   INITIATED → PENDING → SUCCESS
 *                       → FAILED
 *                       → CANCELLED
 */
export class PaymentService {
  /**
   * Initiate a new payment
   */
  async initiatePayment(request: MockPaymentRequest) {
    // Validate invoice exists and belongs to tenant
    const invoice = await prisma.invoice.findFirst({
      where: { id: request.invoiceId, tenantId: request.tenantId },
      include: { tenant: { include: { user: { select: { id: true, name: true } } } } },
    });

    if (!invoice) {
      throw new Error('Invoice not found or does not belong to this tenant');
    }

    const remainingBalance = invoice.totalAmount - invoice.paidAmount;
    if (request.amount <= 0 || request.amount > remainingBalance) {
      throw new Error(`Payment amount must be between ৳1 and ৳${remainingBalance.toLocaleString()}`);
    }

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        invoiceId: request.invoiceId,
        tenantId: request.tenantId,
        amount: request.amount,
        method: request.method,
        status: 'INITIATED',
        phoneNumber: request.phoneNumber || null,
      },
    });

    // Auto-transition to PENDING (simulating gateway processing)
    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'PENDING' },
    });

    await notificationService.create({
      userId: invoice.tenant.user.id,
      title: 'Payment Initiated',
      message: `Your payment of ৳${request.amount.toLocaleString()} via ${request.method} is being processed.`,
      type: NotificationType.PAYMENT_PENDING,
      referenceId: payment.id,
      referenceType: 'payment',
    });

    return updated;
  }

  /**
   * Simulate payment completion (success/fail/cancel)
   * This is the mock endpoint that the demo user clicks to simulate outcomes.
   */
  async simulatePaymentOutcome(paymentId: number, outcome: 'SUCCESS' | 'FAILED' | 'CANCELLED') {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        invoice: {
          include: {
            tenant: { include: { user: { select: { id: true, name: true } } } },
          },
        },
      },
    });

    if (!payment) throw new Error('Payment not found');
    if (payment.status !== 'PENDING') throw new Error('Payment is not in PENDING state');

    if (outcome === 'SUCCESS') {
      return this.processSuccess(payment);
    } else if (outcome === 'FAILED') {
      return this.processFailed(payment);
    } else {
      return this.processCancelled(payment);
    }
  }

  private async processSuccess(payment: any) {
    const now = new Date();

    // Update payment
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'SUCCESS', paidAt: now },
    });

    // Update invoice
    const newPaidAmount = payment.invoice.paidAmount + payment.amount;
    const isFullyPaid = newPaidAmount >= payment.invoice.totalAmount;

    await prisma.invoice.update({
      where: { id: payment.invoiceId },
      data: {
        paidAmount: newPaidAmount,
        status: isFullyPaid ? 'PAID' : 'PARTIAL',
        paidAt: isFullyPaid ? now : null,
      },
    });

    // Notify tenant
    await notificationService.create({
      userId: payment.invoice.tenant.user.id,
      title: 'Payment Successful',
      message: `Your payment of ৳${payment.amount.toLocaleString()} for invoice ${payment.invoice.invoiceNumber} was successful.${isFullyPaid ? ' Invoice is now fully paid!' : ''}`,
      type: NotificationType.PAYMENT_SUCCESS,
      referenceId: payment.id,
      referenceType: 'payment',
    });

    // Notify managers/owners
    const admins = await prisma.user.findMany({
      where: { role: { in: ['OWNER', 'MANAGER'] }, isActive: true },
      select: { id: true },
    });
    for (const admin of admins) {
      await notificationService.create({
        userId: admin.id,
        title: 'Payment Received',
        message: `৳${payment.amount.toLocaleString()} received from ${payment.invoice.tenant.user.name} for invoice ${payment.invoice.invoiceNumber}.`,
        type: NotificationType.PAYMENT_SUCCESS,
        referenceId: payment.id,
        referenceType: 'payment',
      });
    }

    return updatedPayment;
  }

  private async processFailed(payment: any) {
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'FAILED', failureReason: 'Payment failed (simulated)' },
    });

    await notificationService.create({
      userId: payment.invoice.tenant.user.id,
      title: 'Payment Failed',
      message: `Your payment of ৳${payment.amount.toLocaleString()} via ${payment.method} has failed. Please try again.`,
      type: NotificationType.PAYMENT_FAILED,
      referenceId: payment.id,
      referenceType: 'payment',
    });

    return updatedPayment;
  }

  private async processCancelled(payment: any) {
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'CANCELLED' },
    });

    await notificationService.create({
      userId: payment.invoice.tenant.user.id,
      title: 'Payment Cancelled',
      message: `Your payment of ৳${payment.amount.toLocaleString()} has been cancelled.`,
      type: NotificationType.PAYMENT_FAILED,
      referenceId: payment.id,
      referenceType: 'payment',
    });

    return updatedPayment;
  }

  /**
   * Get payment history for a tenant
   */
  async getPaymentHistory(tenantId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where: { tenantId },
        include: { invoice: { select: { invoiceNumber: true, month: true, year: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.payment.count({ where: { tenantId } }),
    ]);

    return {
      payments,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}

export const paymentService = new PaymentService();
export default paymentService;
