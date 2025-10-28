import { QueueManager } from './infra/redis.js';
import { logger } from './infra/logger.js';
import { Observability } from './infra/observability.js';
import Database from './infra/database.js';

async function startWorker(): Promise<void> {
  try {
    await Observability.initialize();

    QueueManager.createQueue('media-processing');
    QueueManager.createQueue('notification');
    QueueManager.createQueue('cleanup');

    QueueManager.createWorker('media-processing', async (job) => {
      logger.info(`Processing media job: ${job.id}`);
      return { processed: true };
    });

    QueueManager.createWorker('notification', async (job) => {
      logger.info(`Processing notification job: ${job.id}`);
      return { sent: true };
    });

    QueueManager.createWorker('cleanup', async (job) => {
      logger.info(`Processing cleanup job: ${job.id}`);
      return { cleaned: true };
    });

    logger.info('✅ Worker started');

    process.on('SIGTERM', async () => {
      logger.info('🛑 Shutting down worker...');
      await QueueManager.close();
      await Observability.shutdown();
      await Database.disconnect();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      logger.info('🛑 Shutting down worker...');
      await QueueManager.close();
      await Observability.shutdown();
      await Database.disconnect();
      process.exit(0);
    });
  } catch (error) {
    logger.error('Failed to start worker:', error);
    process.exit(1);
  }
}

startWorker();
