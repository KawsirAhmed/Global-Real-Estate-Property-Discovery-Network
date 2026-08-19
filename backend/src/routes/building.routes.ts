import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ownerOrManager } from '../middleware/rbac';
import { auditLog } from '../middleware/audit';

const router = Router();

// GET /api/buildings
router.get('/', authenticate, ownerOrManager, async (_req: AuthRequest, res: Response) => {
  try {
    const buildings = await prisma.building.findMany({
      include: {
        _count: { select: { flats: true } },
        flats: {
          select: { status: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    const result = buildings.map((b) => ({
      ...b,
      occupiedFlats: b.flats.filter((f) => f.status === 'OCCUPIED').length,
      vacantFlats: b.flats.filter((f) => f.status !== 'OCCUPIED').length,
      flats: undefined,
    }));

    res.json({ buildings: result });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch buildings' });
  }
});

// POST /api/buildings
router.post('/', authenticate, ownerOrManager, auditLog('CREATE', 'building'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, address, totalFlats, description } = req.body;

    if (!name || !address || !totalFlats) {
      return res.status(400).json({ error: 'Name, address, and totalFlats are required' });
    }

    const count = parseInt(totalFlats);

    // Create building and auto-generate flat records in a transaction
    const building = await prisma.$transaction(async (tx) => {
      const newBuilding = await tx.building.create({
        data: { name, address, totalFlats: count, description },
      });

      // Auto-create flat records (status defaults to VACANT via schema)
      for (let i = 1; i <= count; i++) {
        await tx.flat.create({
          data: {
            buildingId: newBuilding.id,
            flatNumber: String(i),
            floor: 1,
          },
        });
      }

      return newBuilding;
    });

    res.status(201).json({ building });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create building' });
  }
});

// GET /api/buildings/:id
router.get('/:id', authenticate, ownerOrManager, async (req: AuthRequest, res: Response) => {
  try {
    const building = await prisma.building.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        flats: {
          include: {
            tenants: {
              where: { isActive: true },
              include: { user: { select: { name: true, phone: true } } },
            },
          },
          orderBy: [{ floor: 'asc' }, { flatNumber: 'asc' }],
        },
      },
    });

    if (!building) return res.status(404).json({ error: 'Building not found' });
    res.json({ building });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch building' });
  }
});

// PATCH /api/buildings/:id
router.patch('/:id', authenticate, ownerOrManager, auditLog('UPDATE', 'building'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, address, totalFlats, description } = req.body;
    const data: any = {};
    if (name !== undefined) data.name = name;
    if (address !== undefined) data.address = address;
    if (totalFlats !== undefined) data.totalFlats = parseInt(totalFlats);
    if (description !== undefined) data.description = description;

    const building = await prisma.building.update({
      where: { id: parseInt(req.params.id) },
      data,
    });

    res.json({ building });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update building' });
  }
});

// DELETE /api/buildings/:id - Delete building along with all flats and tenants
router.delete('/:id', authenticate, ownerOrManager, auditLog('DELETE', 'building'), async (req: AuthRequest, res: Response) => {
  try {
    const buildingId = parseInt(req.params.id);

    await prisma.$transaction(async (tx) => {
      // Find all tenants assigned to flats in this building
      const tenants = await tx.tenant.findMany({
        where: { flat: { buildingId } },
        select: { userId: true },
      });

      // Delete tenant users (cascades to tenant records)
      if (tenants.length > 0) {
        const userIds = tenants.map((t) => t.userId);
        await tx.user.deleteMany({ where: { id: { in: userIds } } });
      }

      // Delete building (cascades to flats)
      await tx.building.delete({ where: { id: buildingId } });
    });

    res.json({ message: 'Building and all associated tenants deleted' });
  } catch (error) {
    console.error('[Buildings] Delete error:', error);
    res.status(500).json({ error: 'Failed to delete building' });
  }
});

export default router;
