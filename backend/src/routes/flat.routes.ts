import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ownerOrManager } from '../middleware/rbac';
import { auditLog } from '../middleware/audit';

const router = Router();

// GET /api/flats
router.get('/', authenticate, ownerOrManager, async (req: AuthRequest, res: Response) => {
  try {
    const { buildingId, status, search, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (buildingId) where.buildingId = parseInt(buildingId as string);
    if (status) where.status = status;
    if (search) {
      where.flatNumber = { contains: search as string };
    }

    const [flats, total] = await Promise.all([
      prisma.flat.findMany({
        where,
        include: {
          building: { select: { name: true } },
          tenants: {
            where: { isActive: true },
            include: { user: { select: { id: true, name: true, phone: true } } },
            take: 1,
          },
        },
        skip,
        take: parseInt(limit as string),
        orderBy: [{ building: { name: 'asc' } }, { floor: 'asc' }, { flatNumber: 'asc' }],
      }),
      prisma.flat.count({ where }),
    ]);

    res.json({
      flats,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch flats' });
  }
});

// POST /api/flats
router.post('/', authenticate, ownerOrManager, auditLog('CREATE', 'flat'), async (req: AuthRequest, res: Response) => {
  try {
    const {
      buildingId, flatNumber, floor, baseRent, electricityRate,
      waterBill, gasBill, garbageFee, serviceCharge, garageFee,
      bedrooms, bathrooms, area, description,
    } = req.body;

    if (!buildingId || !flatNumber || floor === undefined) {
      return res.status(400).json({ error: 'Building, flat number, and floor are required' });
    }

    const flat = await prisma.flat.create({
      data: {
        buildingId: parseInt(buildingId),
        flatNumber,
        floor: parseInt(floor),
        baseRent: parseFloat(baseRent || '0'),
        electricityRate: parseFloat(electricityRate || '0'),
        waterBill: parseFloat(waterBill || '0'),
        gasBill: parseFloat(gasBill || '0'),
        garbageFee: parseFloat(garbageFee || '0'),
        serviceCharge: parseFloat(serviceCharge || '0'),
        garageFee: parseFloat(garageFee || '0'),
        bedrooms: parseInt(bedrooms || '2'),
        bathrooms: parseInt(bathrooms || '1'),
        area: area ? parseFloat(area) : null,
        description: description || null,
      },
      include: { building: { select: { name: true } } },
    });

    res.status(201).json({ flat });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Flat number already exists in this building' });
    }
    res.status(500).json({ error: 'Failed to create flat' });
  }
});

// GET /api/flats/:id
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const flat = await prisma.flat.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        building: true,
        tenants: {
          include: { user: { select: { id: true, name: true, phone: true, email: true } } },
        },
      },
    });

    if (!flat) return res.status(404).json({ error: 'Flat not found' });
    res.json({ flat });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch flat' });
  }
});

// PATCH /api/flats/:id
router.patch('/:id', authenticate, ownerOrManager, auditLog('UPDATE', 'flat'), async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const {
      status, baseRent, electricityRate, waterBill, gasBill,
      garbageFee, serviceCharge, garageFee, bedrooms, bathrooms,
      area, description,
    } = req.body;

    const data: any = {};
    if (status !== undefined) data.status = status;
    if (baseRent !== undefined) data.baseRent = parseFloat(baseRent);
    if (electricityRate !== undefined) data.electricityRate = parseFloat(electricityRate);
    if (waterBill !== undefined) data.waterBill = parseFloat(waterBill);
    if (gasBill !== undefined) data.gasBill = parseFloat(gasBill);
    if (garbageFee !== undefined) data.garbageFee = parseFloat(garbageFee);
    if (serviceCharge !== undefined) data.serviceCharge = parseFloat(serviceCharge);
    if (garageFee !== undefined) data.garageFee = parseFloat(garageFee);
    if (bedrooms !== undefined) data.bedrooms = parseInt(bedrooms);
    if (bathrooms !== undefined) data.bathrooms = parseInt(bathrooms);
    if (area !== undefined) data.area = parseFloat(area);
    if (description !== undefined) data.description = description;

    const flat = await prisma.flat.update({
      where: { id },
      data,
      include: { building: { select: { name: true } } },
    });

    res.json({ flat });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update flat' });
  }
});

// DELETE /api/flats/:id
router.delete('/:id', authenticate, ownerOrManager, auditLog('DELETE', 'flat'), async (req: AuthRequest, res: Response) => {
  try {
    await prisma.flat.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'Flat deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete flat' });
  }
});

export default router;
