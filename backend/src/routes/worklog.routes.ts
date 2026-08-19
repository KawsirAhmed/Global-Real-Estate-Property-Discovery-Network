import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/work-logs
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { employeeId, date, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (req.user!.role === 'WORKER') {
      const employee = await prisma.employee.findFirst({ where: { userId: req.user!.id } });
      if (employee) where.employeeId = employee.id;
    } else if (employeeId) {
      where.employeeId = parseInt(employeeId as string);
    }
    if (date) where.date = new Date(date as string);

    const [logs, total] = await Promise.all([
      prisma.workLog.findMany({
        where,
        include: {
          employee: { include: { user: { select: { name: true } } } },
          ticket: { select: { id: true, category: true, status: true } },
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { date: 'desc' },
      }),
      prisma.workLog.count({ where }),
    ]);

    res.json({
      workLogs: logs,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch work logs' });
  }
});

// POST /api/work-logs
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { description, ticketId, date, hoursWorked } = req.body;

    const employee = await prisma.employee.findFirst({ where: { userId: req.user!.id } });
    if (!employee) return res.status(400).json({ error: 'Employee profile not found' });

    const log = await prisma.workLog.create({
      data: {
        employeeId: employee.id,
        description,
        ticketId: ticketId ? parseInt(ticketId) : null,
        date: date ? new Date(date) : new Date(),
        hoursWorked: hoursWorked ? parseFloat(hoursWorked) : null,
      },
    });

    res.status(201).json({ workLog: log });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create work log' });
  }
});

export default router;
