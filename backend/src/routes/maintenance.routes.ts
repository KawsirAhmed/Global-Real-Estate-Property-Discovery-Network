import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ownerOrManager } from '../middleware/rbac';
import { auditLog } from '../middleware/audit';
import { NotificationType } from '@prisma/client';
import notificationService from '../services/notification.service';

const router = Router();

// GET /api/maintenance
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { status, category, buildingId, search, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};

    // Role-based filtering
    if (req.user!.role === 'TENANT') {
      const tenant = await prisma.tenant.findFirst({ where: { userId: req.user!.id } });
      if (!tenant) return res.status(404).json({ error: 'Tenant profile not found' });
      where.tenantId = tenant.id;
    } else if (req.user!.role === 'WORKER') {
      where.assignedWorkerId = req.user!.id;
    }

    if (status) where.status = status;
    if (category) where.category = category;
    if (buildingId) {
      where.flat = { buildingId: parseInt(buildingId as string) };
    }

    const [tickets, total] = await Promise.all([
      prisma.maintenanceTicket.findMany({
        where,
        include: {
          tenant: { include: { user: { select: { name: true, phone: true } } } },
          flat: { select: { flatNumber: true, building: { select: { name: true } } } },
          assignedWorker: { select: { name: true, phone: true } },
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.maintenanceTicket.count({ where }),
    ]);

    res.json({
      tickets,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch maintenance tickets' });
  }
});

// POST /api/maintenance - Create ticket (Tenant)
router.post('/', authenticate, auditLog('CREATE', 'maintenance_ticket'), async (req: AuthRequest, res: Response) => {
  try {
    const { category, description, priority } = req.body;

    if (!category || !description) {
      return res.status(400).json({ error: 'Category and description are required' });
    }

    const tenant = await prisma.tenant.findFirst({
      where: { userId: req.user!.id },
      include: { flat: true },
    });

    if (!tenant || !tenant.flatId) {
      return res.status(400).json({ error: 'You must be assigned to a flat to create a ticket' });
    }

    const ticket = await prisma.maintenanceTicket.create({
      data: {
        tenantId: tenant.id,
        flatId: tenant.flatId,
        category,
        description,
        priority: priority || 'MEDIUM',
      },
      include: {
        flat: { select: { flatNumber: true, building: { select: { name: true } } } },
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
        title: 'New Maintenance Ticket',
        message: `${req.user!.name} reported a ${category} issue in ${ticket.flat.building.name} - ${ticket.flat.flatNumber}`,
        type: NotificationType.TICKET_CREATED,
        referenceId: ticket.id,
        referenceType: 'maintenance_ticket',
      });
    }

    res.status(201).json({ ticket });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create maintenance ticket' });
  }
});

// GET /api/maintenance/:id
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const ticket = await prisma.maintenanceTicket.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        tenant: { include: { user: { select: { id: true, name: true, phone: true } } } },
        flat: { include: { building: true } },
        assignedWorker: { select: { id: true, name: true, phone: true } },
        workLogs: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    res.json({ ticket });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch ticket' });
  }
});

// PATCH /api/maintenance/:id/assign - Assign worker (Manager)
router.patch('/:id/assign', authenticate, ownerOrManager, auditLog('UPDATE', 'maintenance_ticket'), async (req: AuthRequest, res: Response) => {
  try {
    const { workerId } = req.body;
    if (!workerId) return res.status(400).json({ error: 'Worker ID is required' });

    const ticket = await prisma.maintenanceTicket.update({
      where: { id: parseInt(req.params.id) },
      data: {
        assignedWorkerId: parseInt(workerId),
        status: 'ASSIGNED',
        assignedAt: new Date(),
      },
      include: {
        flat: { select: { flatNumber: true, building: { select: { name: true } } } },
      },
    });

    // Notify worker
    await notificationService.create({
      userId: parseInt(workerId),
      title: 'New Task Assigned',
      message: `You have been assigned a ${ticket.category} task in ${ticket.flat.building.name} - ${ticket.flat.flatNumber}`,
      type: NotificationType.TICKET_ASSIGNED,
      referenceId: ticket.id,
      referenceType: 'maintenance_ticket',
    });

    res.json({ ticket });
  } catch (error) {
    res.status(500).json({ error: 'Failed to assign worker' });
  }
});

// PATCH /api/maintenance/:id/status - Update status (Worker/Manager)
router.patch('/:id/status', authenticate, auditLog('UPDATE', 'maintenance_ticket'), async (req: AuthRequest, res: Response) => {
  try {
    const { status, completionNotes } = req.body;

    const data: any = { status };
    if (completionNotes) data.completionNotes = completionNotes;
    if (status === 'RESOLVED') data.resolvedAt = new Date();

    const ticket = await prisma.maintenanceTicket.update({
      where: { id: parseInt(req.params.id) },
      data,
      include: {
        tenant: { include: { user: { select: { id: true } } } },
        flat: { select: { flatNumber: true, building: { select: { name: true } } } },
      },
    });

    // Notify tenant on resolution
    if (status === 'RESOLVED') {
      await notificationService.create({
        userId: ticket.tenant.user.id,
        title: 'Maintenance Issue Resolved',
        message: `Your ${ticket.category} issue in ${ticket.flat.building.name} - ${ticket.flat.flatNumber} has been resolved.`,
        type: NotificationType.TICKET_RESOLVED,
        referenceId: ticket.id,
        referenceType: 'maintenance_ticket',
      });

      // Notify owners
      const owners = await prisma.user.findMany({
        where: { role: 'OWNER', isActive: true },
        select: { id: true },
      });
      for (const owner of owners) {
        await notificationService.create({
          userId: owner.id,
          title: 'Ticket Resolved',
          message: `${ticket.category} issue in ${ticket.flat.building.name} - ${ticket.flat.flatNumber} has been resolved.`,
          type: NotificationType.TICKET_RESOLVED,
          referenceId: ticket.id,
          referenceType: 'maintenance_ticket',
        });
      }
    }

    res.json({ ticket });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update ticket status' });
  }
});

export default router;
