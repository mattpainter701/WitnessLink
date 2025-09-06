import express, { Application } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import multer from 'multer';
import { createServer } from 'http';
import { Server } from 'socket.io';

import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import documentRoutes from './controllers/documentController';
import extractionRoutes from './controllers/extractionController';
import searchRoutes from './controllers/searchController';
import { progressService } from './services/progressService';
import { initializeDatabase } from './models/database';
import { fileManager } from './utils/fileManager';

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3000;
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3001',
    methods: ['GET', 'POST']
  }
});

progressService.setSocketServer(io);


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

app.use('/api/documents', documentRoutes);
app.use('/api/extraction', extractionRoutes);
app.use('/api/search', searchRoutes);

app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.use(errorHandler);

if (require.main === module) {
  (async () => {
    try {
      await fileManager.initializeFolders();
      
      httpServer.listen(PORT, () => {
        console.log(`WitnessLink running on port ${PORT}`);
        console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
        console.log(`WebSocket server ready for real-time updates`);
        console.log(`\nNote: Database connection will be established when first accessed.`);
        console.log(`To initialize database: npm run init-db`);
      });

      // Try to initialize database but don't fail if it's not available
      try {
        await initializeDatabase();
        console.log('Database connected successfully!');
      } catch (error) {
        console.warn('Database not available. Some features may be limited:', (error as Error).message);
      }
    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  })();
}

export default app;