import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRouter from './routes/index.js';
import { seedAdminUser } from './lib/seed.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*'
}));
app.use(express.json());

// Mount API Routes
app.use('/api', apiRouter);

// Error handling middleware
app.use((err: any, req: any, res: any, next: any) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Start server
const server = app.listen(PORT, async () => {
  console.log(`[SERVER] Steakz MIS API running on port ${PORT}`);
  
  // Seed admin user on startup
  try {
    await seedAdminUser();
  } catch (error) {
    console.error('[SERVER] Failed to seed admin user during startup:', error);
  }
});

// Handle port already in use
server.on('error', (err: any) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[SERVER] Port ${PORT} is already in use. Please stop the other process or use a different port.`);
    process.exit(1);
  } else {
    throw err;
  }
});

export default app;
