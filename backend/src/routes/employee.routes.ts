import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ownerOrManager, ownerOnly } from '../middleware/rbac';
import { auditLog } from '../middleware/audit';

const router = Router();

// GET /api/employees
router.get('/', authenticate, ownerOrManager, async (req: AuthRequest, res: Response) => {
  try {
    const { search, position, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (position) where.position = { contains: position as string };
    if (search) {
      where.user = {
        OR: [
          { name: { contains: search as string } },
          { email: { contains: search as string } },
        ],
      };
    }

    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, photo: true, role: true },
          },
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.employee.count({ where }),
    ]);

    res.json({
      employees,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch employees' });
  }
});

// GET /api/employees/:id
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const employee = await prisma.employee.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true, photo: true, role: true },
        },
        attendance: { orderBy: { date: 'desc' }, take: 30 },
        leaveRequests: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });

    if (!employee) return res.status(404).json({ error: 'Employee not found' });
    res.json({ employee });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch employee' });
  }
});

// PATCH /api/employees/:id - Update salary, bonus, position (Owner)
router.patch('/:id', authenticate, ownerOnly, auditLog('UPDATE', 'employee'), async (req: AuthRequest, res: Response) => {
  try {
    const { salary, eidBonus, position, department, isActive } = req.body;

    const data: any = {};
    if (salary !== undefined) data.salary = parseFloat(salary);
    if (eidBonus !== undefined) data.eidBonus = parseFloat(eidBonus);
    if (position !== undefined) data.position = position;
    if (department !== undefined) data.department = department;
    if (isActive !== undefined) data.isActive = isActive;

    const employee = await prisma.employee.update({
      where: { id: parseInt(req.params.id) },
      data,
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    res.json({ employee });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update employee' });
  }
});

export default router;
