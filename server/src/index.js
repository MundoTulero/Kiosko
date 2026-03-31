import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import rolesRoutes from './routes/roles.js';
import kioskRoutes from './routes/kiosk.js';
import orgRoutes from './routes/org.js';
import dashboardRoutes from './routes/dashboard.js';
import { runPortalMigrations } from './migrate.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['*'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

const corsOrigins = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['*'];

app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json({ limit: '10mb' })); // Increased limit for potential image data if sent via REST
app.use(morgan('dev'));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/auth', authRoutes);
app.use('/portal', usersRoutes);
app.use('/portal', rolesRoutes);
app.use('/kiosk', kioskRoutes);
app.use('/portal', orgRoutes);
app.use('/portal', dashboardRoutes);

// Socket.io logic for relaying monitoring data and chat
io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('join-room', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`Socket ${socket.id} joined room user_${userId}`);
  });

  socket.on('screen-frame', (data) => {
    // console.log(`[Socket] Frame received from user ${data.userId}`);
    // The original code used io.to, which sends to all sockets in the room except the sender.
    // The instruction uses socket.to, which sends to all sockets in the room except the sender.
    // This change in behavior is preserved as per instruction.
    if (data.userId && data.frame) {
      socket.to(`user_${data.userId}`).emit('screen-update', data.frame);
    }
  });

  socket.on('chat-message', (data) => {
    console.log(`[Socket] Chat message from ${data.fromAdmin ? 'Admin' : 'User'} to room user_${data.userId}: ${data.message}`);
    // The original code used io.to, which sends to all sockets in the room except the sender.
    // The instruction uses socket.to, which sends to all sockets in the room except the sender.
    // This change in behavior is preserved as per instruction.
    if (data.userId && data.message) {
      socket.to(`user_${data.userId}`).emit('new-chat-message', {
        message: data.message,
        fromAdmin: data.fromAdmin,
        timestamp: new Date()
      });
    }
  });

  socket.on('start-monitoring', (userId) => {
    console.log(`[Socket] Starting monitoring for user ${userId}`);
    // The original code used io.to, which sends to all sockets in the room except the sender.
    // The instruction uses socket.to, which sends to all sockets in the room except the sender.
    // This change in behavior is preserved as per instruction.
    socket.to(`user_${userId}`).emit('monitoring-request', { active: true });
  });

  socket.on('stop-monitoring', (userId) => {
    console.log(`[Socket] Stopping monitoring for user ${userId}`);
    // The original code used io.to, which sends to all sockets in the room except the sender.
    // The instruction uses socket.to, which sends to all sockets in the room except the sender.
    // This change in behavior is preserved as per instruction.
    socket.to(`user_${userId}`).emit('monitoring-request', { active: false });
  });

  socket.on('disconnect', (reason) => {
    console.log(`[Socket] Disconnected: ${socket.id}. Reason: ${reason}`);
  });
});

const port = Number(process.env.PORT || 4000);

async function start() {
  await runPortalMigrations();
  httpServer.listen(port, '0.0.0.0', () => {
    // eslint-disable-next-line no-console
    console.log(`API with Socket.io listening on port ${port}`);
  });
}

// eslint-disable-next-line no-console
start().catch((e) => console.error('Failed to start server', e));
