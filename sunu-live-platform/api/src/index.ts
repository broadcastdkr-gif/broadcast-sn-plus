import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { logger } from './utils/logger';
import { initDatabase } from './database';
import { authRouter } from './routes/auth';
import { streamsRouter } from './routes/streams';
import { systemRouter } from './routes/system';
import { errorHandler } from './middleware/errorHandler';
import { initFallback } from './services/ffmpeg';
import { initRecordings } from './services/recording';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRouter);
app.use('/api/streams', streamsRouter);
app.use('/api/system', systemRouter);

// Error handling
app.use(errorHandler);

// Initialize database and start server
initDatabase()
  .then(() => {
    // Initialize fallback and recordings directories
    initFallback();
    initRecordings();
    
    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`🚀 API Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    logger.error('Failed to initialize database:', error);
    process.exit(1);
  });

