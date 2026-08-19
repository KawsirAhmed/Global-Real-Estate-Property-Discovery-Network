import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ownerOrManager } from '../middleware/rbac';

const router = Router();

// POST /api/attendance - Mark attendance
router.post('/', authenticate, ownerOrManager, async (req: AuthRequest, res: Response) => {
  try {
    const { employeeId, date, status, checkIn, checkOut, notes } = req.body;

    const attendance = await prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId: parseInt(employeeId),
          date: new Date(date),
        },
      },
      create: {
        employeeId: parseInt(employeeId),
        date: new Date(date),
        status: status || 'PRESENT',
        checkIn: checkIn ? new Date(checkIn) : null,
        checkOut: checkOut ? new Date(checkOut) : null,
        notes: notes || null,
      },
      update: {
        status: status || 'PRESENT',
        checkIn: checkIn ? new Date(checkIn) : undefined,
        checkOut: checkOut ? new Date(checkOut) : undefined,
        notes: notes || undefined,
      },
    });

    res.json({ attendance });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark attendance' });
  }
});

// GET /api/attendance
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { employeeId, startDate, endDate, page = '1', limit = '31' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (req.user!.role === 'WORKER') {
      const employee = await prisma.employee.findFirst({ where: { userId: req.user!.id } });
      if (employee) where.employeeId = employee.id;
    } else if (employeeId) {
      where.employeeId = parseInt(employeeId as string);
    }

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    const [records, total] = await Promise.all([
      prisma.attendance.findMany({
        where,
        include: { employee: { include: { user: { select: { name: true } } } } },
        skip,
        take: parseInt(limit as string),
        orderBy: { date: 'desc' },
      }),
      prisma.attendance.count({ where }),
    ]);

    res.json({
      attendance: records,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch attendance records' });
  }
});

export default router;
