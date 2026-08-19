import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app';
import { initCronJobs } from './services/cron.service';
import notificationService from './services/notification.service';

const PORT = process.env.PORT || 5001;

const server = http.createServer(app);

// Socket.IO setup
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Store io instance for use in services
app.set('io', io);
notificationService.setIO(io);

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  // Join user-specific room for targeted notifications
  socket.on('join', (userId: string) => {
    socket.join(`user_${userId}`);
    console.log(`[Socket.IO] User ${userId} joined room`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// Initialize cron jobs
initCronJobs();

server.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════════════╗
  ║  Property Handling System — Backend API          ║
  ║  Running on http://localhost:${PORT}               ║
  ║  Environment: ${process.env.NODE_ENV || 'development'}                  ║
  ╚══════════════════════════════════════════════════╝
  `);
});

export { io };
export default server;
