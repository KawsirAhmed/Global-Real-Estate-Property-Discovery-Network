import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ownerOrManager } from '../middleware/rbac';
import { auditLog } from '../middleware/audit';
import billingService from '../services/billing.service';
import pdfService from '../services/pdf.service';

const router = Router();

// GET /api/invoices
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { tenantId, status, month, year, buildingId, search, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};

    // Tenant can only see own invoices
    if (req.user!.role === 'TENANT') {
      const tenant = await prisma.tenant.findFirst({ where: { userId: req.user!.id } });
      if (!tenant) return res.status(404).json({ error: 'Tenant profile not found' });
      where.tenantId = tenant.id;
    } else {
      if (tenantId) where.tenantId = parseInt(tenantId as string);
    }

    if (status) where.status = status;
    if (month) where.month = parseInt(month as string);
    if (year) where.year = parseInt(year as string);
    if (buildingId) {
      where.flat = { buildingId: parseInt(buildingId as string) };
    }
    if (search) {
      where.invoiceNumber = { contains: search as string };
    }

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          tenant: { include: { user: { select: { name: true, phone: true } } } },
          flat: { select: { flatNumber: true, building: { select: { name: true } } } },
        },
        skip,
        take: parseInt(limit as string),
        orderBy: [{ year: 'desc' }, { month: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.invoice.count({ where }),
    ]);

    res.json({
      invoices,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
});

// POST /api/invoices/generate - Generate monthly invoices
router.post('/generate', authenticate, ownerOrManager, auditLog('CREATE', 'invoice'), async (req: AuthRequest, res: Response) => {
  try {
    const { month, year } = req.body;
    const result = await billingService.generateMonthlyInvoices(
      month ? parseInt(month) : undefined,
      year ? parseInt(year) : undefined
    );
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to generate invoices' });
  }
});

// GET /api/invoices/:id
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        tenant: { include: { user: { select: { id: true, name: true, phone: true, email: true } } } },
        flat: { include: { building: true } },
        payments: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    // Tenant data isolation
    if (req.user!.role === 'TENANT' && invoice.tenant.userId !== req.user!.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ invoice });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch invoice' });
  }
});

// PATCH /api/invoices/:id - Update invoice line items (Manager/Owner)
router.patch('/:id', authenticate, ownerOrManager, auditLog('UPDATE', 'invoice'), async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const {
      baseRent, electricityBill, waterBill, gasBill,
      garbageFee, serviceCharge, garageFee, notes,
    } = req.body;

    const invoice = await prisma.invoice.findUnique({ where: { id } });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const data: any = {};
    if (baseRent !== undefined) data.baseRent = parseFloat(baseRent);
    if (electricityBill !== undefined) data.electricityBill = parseFloat(electricityBill);
    if (waterBill !== undefined) data.waterBill = parseFloat(waterBill);
    if (gasBill !== undefined) data.gasBill = parseFloat(gasBill);
    if (garbageFee !== undefined) data.garbageFee = parseFloat(garbageFee);
    if (serviceCharge !== undefined) data.serviceCharge = parseFloat(serviceCharge);
    if (garageFee !== undefined) data.garageFee = parseFloat(garageFee);
    if (notes !== undefined) data.notes = notes;

    // Recalculate total
    const updated = {
      baseRent: data.baseRent ?? invoice.baseRent,
      electricityBill: data.electricityBill ?? invoice.electricityBill,
      waterBill: data.waterBill ?? invoice.waterBill,
      gasBill: data.gasBill ?? invoice.gasBill,
      garbageFee: data.garbageFee ?? invoice.garbageFee,
      serviceCharge: data.serviceCharge ?? invoice.serviceCharge,
      garageFee: data.garageFee ?? invoice.garageFee,
    };

    data.totalAmount =
      updated.baseRent + updated.electricityBill + updated.waterBill +
      updated.gasBill + updated.garbageFee + updated.serviceCharge +
      updated.garageFee + invoice.previousDues;

    // Update status based on paid amount
    if (invoice.paidAmount >= data.totalAmount) {
      data.status = 'PAID';
    } else if (invoice.paidAmount > 0) {
      data.status = 'PARTIAL';
    }

    const result = await prisma.invoice.update({ where: { id }, data });
    res.json({ invoice: result });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update invoice' });
  }
});

// POST /api/invoices/:id/receipt - Generate PDF receipt
router.post('/:id/receipt', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pdfUrl = await pdfService.generateReceipt(parseInt(req.params.id));
    res.json({ pdfUrl });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to generate receipt' });
  }
});

// POST /api/invoices/mark-overdue - Manually trigger overdue check
router.post('/mark-overdue', authenticate, ownerOrManager, async (_req: AuthRequest, res: Response) => {
  try {
    const result = await billingService.markOverdueInvoices();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark overdue invoices' });
  }
});

export default router;
