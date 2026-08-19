import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import dashboardService from '../services/dashboard.service';

const router = Router();

// GET /api/dashboard
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    let data;

    switch (req.user!.role) {
      case 'OWNER':
      case 'MANAGER':
        data = await dashboardService.getAdminDashboard();
        break;
      case 'TENANT':
        data = await dashboardService.getTenantDashboard(req.user!.id);
        break;
      case 'WORKER':
        data = await dashboardService.getWorkerDashboard(req.user!.id);
        break;
      default:
        return res.status(403).json({ error: 'Unknown role' });
    }

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch dashboard data' });
  }
});

export default router;
