// server/index.js  — COMPLETE REPLACEMENT
// Only 3 lines added compared to your original:
//   Line 9:  import modelRoutes
//   Line 10: import checkModelHealth
//   Line 31: app.use('/api/model', modelRoutes)
//   Line 38: await checkModelHealth()

import { PrismaClient } from '@prisma/client';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import conversationRoutes from './routes/conversationRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import exploreRoutes from './routes/exploreRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import modelRoutes from './routes/modelRoutes.js';                   // ← NEW LINE 1
import { checkModelHealth } from './services/modelService.js';       // ← NEW LINE 2

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/explore', exploreRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/model', modelRoutes);                                   // ← NEW LINE 3

// Static files
app.use('/uploads', express.static('uploads'));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  await checkModelHealth();                                           // ← NEW LINE 4
});

export { prisma };
