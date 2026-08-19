import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ownerOrManager } from '../middleware/rbac';
import { auditLog } from '../middleware/audit';

const router = Router();

// GET /api/settlements
router.get('/', authenticate, ownerOrManager, async (req: AuthRequest, res: Response) => {
  try {
    const { month, year, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (month) where.month = parseInt(month as string);
    if (year) where.year = parseInt(year as string);

    const [settlements, total] = await Promise.all([
      prisma.settlement.findMany({
        where,
        skip,
        take: parseInt(limit as string),
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
      }),
      prisma.settlement.count({ where }),
    ]);

    res.json({
      settlements,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch settlements' });
  }
});

// POST /api/settlements
router.post('/', authenticate, ownerOrManager, auditLog('CREATE', 'settlement'), async (req: AuthRequest, res: Response) => {
  try {
    const { month, year, totalCollected, totalRemitted, utilityPayments, notes } = req.body;

    const settlement = await prisma.settlement.create({
      data: {
        managerId: req.user!.id,
        month: parseInt(month),
        year: parseInt(year),
        totalCollected: parseFloat(totalCollected || '0'),
        totalRemitted: parseFloat(totalRemitted || '0'),
        utilityPayments: parseFloat(utilityPayments || '0'),
        notes: notes || null,
        settledAt: new Date(),
      },
    });

    res.status(201).json({ settlement });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Settlement already exists for this month' });
    }
    res.status(500).json({ error: 'Failed to create settlement' });
  }
});

// PATCH /api/settlements/:id
router.patch('/:id', authenticate, ownerOrManager, auditLog('UPDATE', 'settlement'), async (req: AuthRequest, res: Response) => {
  try {
    const { totalCollected, totalRemitted, utilityPayments, notes, receiptUrls, voucherUrls } = req.body;

    const data: any = {};
    if (totalCollected !== undefined) data.totalCollected = parseFloat(totalCollected);
    if (totalRemitted !== undefined) data.totalRemitted = parseFloat(totalRemitted);
    if (utilityPayments !== undefined) data.utilityPayments = parseFloat(utilityPayments);
    if (notes !== undefined) data.notes = notes;
    if (receiptUrls !== undefined) data.receiptUrls = receiptUrls;
    if (voucherUrls !== undefined) data.voucherUrls = voucherUrls;

    const settlement = await prisma.settlement.update({
      where: { id: parseInt(req.params.id) },
      data,
    });

    res.json({ settlement });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update settlement' });
  }
});

export default router;
