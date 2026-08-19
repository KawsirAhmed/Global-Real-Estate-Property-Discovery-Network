import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ownerOrManager } from '../middleware/rbac';
import { auditLog } from '../middleware/audit';

const router = Router();

// GET /api/tenants
router.get('/', authenticate, ownerOrManager, async (req: AuthRequest, res: Response) => {
  try {
    const { buildingId, flatId, search, isActive, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (flatId) where.flatId = parseInt(flatId as string);
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (buildingId) {
      where.flat = { buildingId: parseInt(buildingId as string) };
    }
    if (search) {
      where.user = {
        OR: [
          { name: { contains: search as string } },
          { email: { contains: search as string } },
          { phone: { contains: search as string } },
        ],
      };
    }

    const [tenants, total] = await Promise.all([
      prisma.tenant.findMany({
        where,
        include: {
          user: {
            select: {
              id: true, name: true, email: true, phone: true,
              photo: true, nid: true, dob: true, occupation: true,
            },
          },
          flat: { include: { building: { select: { name: true } } } },
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.tenant.count({ where }),
    ]);

    res.json({
      tenants,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tenants' });
  }
});

// GET /api/tenants/:id
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);

    const tenant = await prisma.tenant.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true, name: true, email: true, phone: true,
            photo: true, nid: true, dob: true, occupation: true,
          },
        },
        flat: { include: { building: true } },
        invoices: { orderBy: [{ year: 'desc' }, { month: 'desc' }], take: 12 },
        payments: { where: { status: 'SUCCESS' }, orderBy: { paidAt: 'desc' }, take: 10 },
        tickets: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });

    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

    // Tenant data isolation: tenants can only view their own data
    if (req.user!.role === 'TENANT' && tenant.userId !== req.user!.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ tenant });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tenant' });
  }
});

// PATCH /api/tenants/:id - Update tenant (assign flat, update lease, etc.)
router.patch('/:id', authenticate, ownerOrManager, auditLog('UPDATE', 'tenant'), async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const {
      flatId, leaseStart, leaseEnd, emergencyContact, emergencyPhone,
      familyMembers, moveInDate, isActive,
    } = req.body;

    const data: any = {};
    if (flatId !== undefined) data.flatId = flatId ? parseInt(flatId) : null;
    if (leaseStart !== undefined) data.leaseStart = new Date(leaseStart);
    if (leaseEnd !== undefined) data.leaseEnd = new Date(leaseEnd);
    if (emergencyContact !== undefined) data.emergencyContact = emergencyContact;
    if (emergencyPhone !== undefined) data.emergencyPhone = emergencyPhone;
    if (familyMembers !== undefined) data.familyMembers = familyMembers;
    if (moveInDate !== undefined) data.moveInDate = new Date(moveInDate);
    if (isActive !== undefined) data.isActive = isActive;

    // If assigning a flat, update flat status
    if (flatId) {
      await prisma.flat.update({
        where: { id: parseInt(flatId) },
        data: { status: 'OCCUPIED' },
      });
    }

    const tenant = await prisma.tenant.update({
      where: { id },
      data,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        flat: { include: { building: { select: { name: true } } } },
      },
    });

    res.json({ tenant });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update tenant' });
  }
});

// DELETE /api/tenants/:id - Delete tenant and set flat to TO_LET
router.delete('/:id', authenticate, ownerOrManager, auditLog('DELETE', 'tenant'), async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);

    const tenant = await prisma.tenant.findUnique({
      where: { id },
      select: { userId: true, flatId: true },
    });

    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

    await prisma.$transaction(async (tx) => {
      // Set the flat status to TO_LET if tenant had a flat
      if (tenant.flatId) {
        await tx.flat.update({
          where: { id: tenant.flatId },
          data: { status: 'TO_LET' },
        });
      }

      // Delete the user (cascades to tenant record)
      await tx.user.delete({ where: { id: tenant.userId } });
    });

    res.json({ message: 'Tenant deleted successfully' });
  } catch (error) {
    console.error('[Tenants] Delete error:', error);
    res.status(500).json({ error: 'Failed to delete tenant' });
  }
});

export default router;
