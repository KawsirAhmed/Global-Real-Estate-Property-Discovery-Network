import { Router, Response } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ownerOrManager } from '../middleware/rbac';
import { auditLog } from '../middleware/audit';

const router = Router();

// GET /api/users - List all users (Owner/Manager)
router.get('/', authenticate, ownerOrManager, async (req: AuthRequest, res: Response) => {
  try {
    const { role, search, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { name: { contains: search as string } },
        { email: { contains: search as string } },
        { phone: { contains: search as string } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true, email: true, role: true, name: true, phone: true,
          photo: true, isActive: true, createdAt: true,
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      users,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// POST /api/users - Create user (Owner/Manager only)
router.post('/', authenticate, ownerOrManager, auditLog('CREATE', 'user'), async (req: AuthRequest, res: Response) => {
  try {
    const { email, password, role, name, phone, nid, dob, occupation, flatId, leaseStart, leaseEnd } = req.body;

    if (!email || !password || !role || !name) {
      return res.status(400).json({ error: 'Email, password, role, and name are required' });
    }

    // Tenant-specific validation: flat and lease are required
    if (role === 'TENANT') {
      if (!flatId || !leaseStart || !leaseEnd) {
        return res.status(400).json({ error: 'Flat, lease start date, and lease end date are required for tenants' });
      }
      // Verify the flat exists and is vacant
      const flat = await prisma.flat.findUnique({ where: { id: parseInt(flatId) } });
      if (!flat) {
        return res.status(404).json({ error: 'Selected flat not found' });
      }
      if (flat.status === 'OCCUPIED') {
        return res.status(409).json({ error: 'Selected flat is already occupied' });
      }
    }

    // Only Owner can create Manager/Owner accounts
    if (['OWNER', 'MANAGER'].includes(role) && req.user!.role !== 'OWNER') {
      return res.status(403).json({ error: 'Only Owner can create Manager or Owner accounts' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Use a transaction for atomicity
    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          role,
          name,
          phone: phone || null,
          nid: nid || null,
          dob: dob ? new Date(dob) : null,
          occupation: occupation || null,
        },
        select: {
          id: true, email: true, role: true, name: true, phone: true,
          isActive: true, createdAt: true,
        },
      });

      // Auto-create tenant or employee profile
      if (role === 'TENANT') {
        await tx.tenant.create({
          data: {
            userId: createdUser.id,
            flatId: parseInt(flatId),
            leaseStart: new Date(leaseStart),
            leaseEnd: new Date(leaseEnd),
            moveInDate: new Date(leaseStart),
          },
        });
        // Mark the flat as occupied
        await tx.flat.update({
          where: { id: parseInt(flatId) },
          data: { status: 'OCCUPIED' },
        });
      } else if (['MANAGER', 'WORKER'].includes(role)) {
        await tx.employee.create({
          data: {
            userId: createdUser.id,
            position: role === 'MANAGER' ? 'Building Manager' : 'Maintenance Worker',
          },
        });
      }

      return createdUser;
    });

    res.status(201).json({ user });
  } catch (error: any) {
    console.error('[Users] Create error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// GET /api/users/:id
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);

    // Tenants/workers can only view their own profile
    if (['TENANT', 'WORKER'].includes(req.user!.role) && req.user!.id !== id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, role: true, name: true, phone: true,
        photo: true, nid: true, dob: true, occupation: true, isActive: true,
        createdAt: true,
        tenant: { include: { flat: { include: { building: true } } } },
        employee: true,
      },
    });

    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// PATCH /api/users/:id
router.patch('/:id', authenticate, auditLog('UPDATE', 'user'), async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);

    // Users can update their own profile; Owner/Manager can update others
    if (!['OWNER', 'MANAGER'].includes(req.user!.role) && req.user!.id !== id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { name, phone, nid, dob, occupation, isActive, password } = req.body;

    const data: any = {};
    if (name !== undefined) data.name = name;
    if (phone !== undefined) data.phone = phone;
    if (nid !== undefined) data.nid = nid;
    if (dob !== undefined) data.dob = new Date(dob);
    if (occupation !== undefined) data.occupation = occupation;
    if (isActive !== undefined && ['OWNER', 'MANAGER'].includes(req.user!.role)) {
      data.isActive = isActive;
    }
    if (password) {
      data.password = await bcrypt.hash(password, 10);
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true, email: true, role: true, name: true, phone: true,
        photo: true, isActive: true, createdAt: true,
      },
    });

    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

export default router;
