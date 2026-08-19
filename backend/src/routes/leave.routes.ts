import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ownerOrManager } from '../middleware/rbac';
import { auditLog } from '../middleware/audit';
import { NotificationType } from '@prisma/client';
import notificationService from '../services/notification.service';

const router = Router();

// GET /api/leave
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { status, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (req.user!.role === 'WORKER') {
      const employee = await prisma.employee.findFirst({ where: { userId: req.user!.id } });
      if (employee) where.employeeId = employee.id;
    }
    if (status) where.status = status;

    const [requests, total] = await Promise.all([
      prisma.leaveRequest.findMany({
        where,
        include: { employee: { include: { user: { select: { name: true } } } } },
        skip,
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.leaveRequest.count({ where }),
    ]);

    res.json({
      leaveRequests: requests,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch leave requests' });
  }
});

// POST /api/leave - Submit leave request (Worker)
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { type, startDate, endDate, reason } = req.body;

    const employee = await prisma.employee.findFirst({ where: { userId: req.user!.id } });
    if (!employee) return res.status(400).json({ error: 'Employee profile not found' });

    const leave = await prisma.leaveRequest.create({
      data: {
        employeeId: employee.id,
        type,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason: reason || null,
      },
    });

    // Notify managers
    const managers = await prisma.user.findMany({
      where: { role: { in: ['OWNER', 'MANAGER'] }, isActive: true },
      select: { id: true },
    });
    for (const mgr of managers) {
      await notificationService.create({
        userId: mgr.id,
        title: 'Leave Request Submitted',
        message: `${req.user!.name} has submitted a ${type} leave request.`,
        type: NotificationType.LEAVE_SUBMITTED,
        referenceId: leave.id,
        referenceType: 'leave_request',
      });
    }

    res.status(201).json({ leaveRequest: leave });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit leave request' });
  }
});

// PATCH /api/leave/:id - Approve/reject (Manager/Owner)
router.patch('/:id', authenticate, ownerOrManager, auditLog('UPDATE', 'leave_request'), async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body; // APPROVED or REJECTED

    const leave = await prisma.leaveRequest.update({
      where: { id: parseInt(req.params.id) },
      data: {
        status,
        approvedBy: req.user!.id,
        approvedAt: new Date(),
      },
      include: { employee: { include: { user: { select: { id: true } } } } },
    });

    // Notify employee
    const notifType = status === 'APPROVED'
      ? NotificationType.LEAVE_APPROVED
      : NotificationType.LEAVE_REJECTED;

    await notificationService.create({
      userId: leave.employee.user.id,
      title: `Leave Request ${status === 'APPROVED' ? 'Approved' : 'Rejected'}`,
      message: `Your ${leave.type} leave request has been ${status.toLowerCase()}.`,
      type: notifType,
      referenceId: leave.id,
      referenceType: 'leave_request',
    });

    res.json({ leaveRequest: leave });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update leave request' });
  }
});

export default router;
