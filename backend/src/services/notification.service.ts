import { NotificationType } from '@prisma/client';
import prisma from '../lib/prisma';

interface CreateNotificationParams {
  userId: number;
  title: string;
  message: string;
  type: NotificationType;
  referenceId?: number;
  referenceType?: string;
}

export class NotificationService {
  private io: any;

  constructor(io?: any) {
    this.io = io;
  }

  setIO(io: any) {
    this.io = io;
  }

  async create(params: CreateNotificationParams) {
    const notification = await prisma.notification.create({
      data: {
        userId: params.userId,
        title: params.title,
        message: params.message,
        type: params.type,
        referenceId: params.referenceId || null,
        referenceType: params.referenceType || null,
      },
    });

    // Emit real-time notification via Socket.IO
    if (this.io) {
      const unreadCount = await prisma.notification.count({
        where: { userId: params.userId, isRead: false },
      });

      this.io.to(`user_${params.userId}`).emit('notification', {
        notification,
        unreadCount,
      });
    }

    return notification;
  }

  async createForMultipleUsers(userIds: number[], params: Omit<CreateNotificationParams, 'userId'>) {
    const notifications = await Promise.all(
      userIds.map((userId) => this.create({ ...params, userId }))
    );
    return notifications;
  }

  async getByUser(userId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.notification.count({ where: { userId } }),
      prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async markAsRead(notificationId: number, userId: number) {
    return prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllAsRead(userId: number) {
    return prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async getUnreadCount(userId: number) {
    return prisma.notification.count({
      where: { userId, isRead: false },
    });
  }
}

export const notificationService = new NotificationService();
export default notificationService;
