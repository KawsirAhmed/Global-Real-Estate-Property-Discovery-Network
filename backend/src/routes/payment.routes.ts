import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { auditLog } from '../middleware/audit';
import paymentService from '../services/payment.service';

const router = Router();

// GET /api/payments
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { tenantId, status, method, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};

    if (req.user!.role === 'TENANT') {
      const tenant = await prisma.tenant.findFirst({ where: { userId: req.user!.id } });
      if (!tenant) return res.status(404).json({ error: 'Tenant profile not found' });
      where.tenantId = tenant.id;
    } else {
      if (tenantId) where.tenantId = parseInt(tenantId as string);
    }

    if (status) where.status = status;
    if (method) where.method = method;

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          tenant: { include: { user: { select: { name: true } } } },
          invoice: { select: { invoiceNumber: true, month: true, year: true, flatId: true } },
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.payment.count({ where }),
    ]);

    res.json({
      payments,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

// POST /api/payments - Initiate a mock payment
router.post('/', authenticate, auditLog('CREATE', 'payment'), async (req: AuthRequest, res: Response) => {
  try {
    const { invoiceId, amount, method, phoneNumber } = req.body;

    if (!invoiceId || !amount || !method) {
      return res.status(400).json({ error: 'Invoice ID, amount, and method are required' });
    }

    // Get tenant ID
    let tenantId: number;
    if (req.user!.role === 'TENANT') {
      const tenant = await prisma.tenant.findFirst({ where: { userId: req.user!.id } });
      if (!tenant) return res.status(404).json({ error: 'Tenant profile not found' });
      tenantId = tenant.id;
    } else {
      const invoice = await prisma.invoice.findUnique({ where: { id: parseInt(invoiceId) } });
      if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
      tenantId = invoice.tenantId;
    }

    const payment = await paymentService.initiatePayment({
      invoiceId: parseInt(invoiceId),
      tenantId,
      amount: parseFloat(amount),
      method,
      phoneNumber,
    });

    res.status(201).json({ payment });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to initiate payment' });
  }
});

// PATCH /api/payments/:id/simulate - Simulate payment outcome (demo)
router.patch('/:id/simulate', authenticate, auditLog('UPDATE', 'payment'), async (req: AuthRequest, res: Response) => {
  try {
    const { outcome } = req.body; // SUCCESS, FAILED, CANCELLED

    if (!['SUCCESS', 'FAILED', 'CANCELLED'].includes(outcome)) {
      return res.status(400).json({ error: 'Outcome must be SUCCESS, FAILED, or CANCELLED' });
    }

    const payment = await paymentService.simulatePaymentOutcome(
      parseInt(req.params.id),
      outcome
    );

    res.json({ payment });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to simulate payment' });
  }
});

// GET /api/payments/:id
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        tenant: { include: { user: { select: { id: true, name: true } } } },
        invoice: true,
      },
    });

    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    // Tenant data isolation
    if (req.user!.role === 'TENANT' && payment.tenant.userId !== req.user!.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ payment });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch payment' });
  }
});

export default router;
