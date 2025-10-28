import express, { Request, Response } from 'express';
import helmet from 'helmet';
import compression from 'compression';
import { AppConfig } from './infra/config.js';
import { logger } from './infra/logger.js';
import { botApp } from './bot/index.js';
import { Observability } from './infra/observability.js';
import { metrics } from './services/metrics.js';
import Database from './infra/database.js';
import { QueueManager } from './infra/redis.js';

export class Server {
  private app: express.Application;
  private port: number;

  constructor() {
    this.app = express();
    this.port = AppConfig.bot.port;
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  private setupMiddleware(): void {
    this.app.use(helmet());
    this.app.use(compression());
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));

    this.app.use((req, res, next) => {
      (req as any).startTime = Date.now();
      next();
    });
  }

  private setupRoutes(): void {
    this.app.get('/health', async (req, res) => {
      try {
        const [dbHealth, redisHealth] = await Promise.all([
          Database.healthCheck(),
          true,
        ]);

        const status = dbHealth && redisHealth ? 200 : 503;

        res.status(status).json({
          status: status === 200 ? 'ok' : 'error',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          checks: {
            database: dbHealth ? 'ok' : 'error',
            redis: redisHealth ? 'ok' : 'error',
          },
        });
      } catch (error) {
        res.status(500).json({
          status: 'error',
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    });

    this.app.get('/metrics', async (req, res) => {
      try {
        res.set('Content-Type', metrics.getRegister().contentType);
        const metricsData = await metrics.getMetrics();
        res.send(metricsData);
      } catch (error) {
        res.status(500).json({ error: 'Failed to get metrics' });
      }
    });

    this.app.post('/telegram/webhook', (req: Request, res: Response) => {
      botApp.getBot().handleUpdate(req.body, res);
    });

    this.app.get('/', (req, res) => {
      res.json({
        name: 'NewAge Bot API',
        version: '1.0.0',
        status: 'running',
      });
    });
  }

  private setupErrorHandling(): void {
    this.app.use((err: any, req: Request, res: Response, next: any) => {
      logger.error('Express error:', err);

      res.status(500).json({
        error: AppConfig.isDev ? err.message : 'Internal Server Error',
      });
    });

    this.app.use((req, res) => {
      res.status(404).json({
        error: 'Not Found',
        path: req.path,
      });
    });
  }

  async start(): Promise<void> {
    try {
      await Observability.initialize();

      await botApp.initialize();
      await botApp.launch();

      await this.app.listen(this.port, () => {
        logger.info(`🚀 Server running on port ${this.port}`);
        logger.info(`📊 Health check: http://localhost:${this.port}/health`);
        logger.info(`📈 Metrics: http://localhost:${this.port}/metrics`);
      });
    } catch (error) {
      logger.error('Failed to start server:', error);
      process.exit(1);
    }
  }

  async stop(): Promise<void> {
    logger.info('🛑 Shutting down server...');

    await botApp.stop();
    await QueueManager.close();
    await Observability.shutdown();

    logger.info('✅ Server shutdown complete');
    process.exit(0);
  }
}

export const server = new Server();

process.on('SIGTERM', () => server.stop());
process.on('SIGINT', () => server.stop());
