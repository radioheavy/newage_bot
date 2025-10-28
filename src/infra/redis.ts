import Redis from 'ioredis';
import { Queue, Worker, QueueEvents, JobsOptions } from 'bullmq';
import { AppConfig } from './config.js';
import { logger } from './logger.js';

export class RedisClient {
  private static instance: Redis;
  private static connectionConfig = {
    host: AppConfig.redis.host,
    port: AppConfig.redis.port,
    password: AppConfig.redis.password,
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: 3,
    lazyConnect: false,
  };

  static getInstance(): Redis {
    if (!RedisClient.instance) {
      RedisClient.instance = new Redis(this.connectionConfig);

      RedisClient.instance.on('connect', () => {
        logger.info('🔗 Redis connected');
      });

      RedisClient.instance.on('error', (error) => {
        logger.error('❌ Redis connection error:', error);
      });

      RedisClient.instance.on('close', () => {
        logger.warn('⚠️  Redis connection closed');
      });
    }

    return RedisClient.instance;
  }

  static async disconnect(): Promise<void> {
    if (RedisClient.instance) {
      await RedisClient.instance.quit();
      logger.info('🔌 Redis disconnected');
    }
  }

  static async healthCheck(): Promise<boolean> {
    try {
      const result = await RedisClient.instance.ping();
      return result === 'PONG';
    } catch (error) {
      logger.error('❌ Redis health check failed:', error);
      return false;
    }
  }
}

export const redis = RedisClient.getInstance();

export class QueueManager {
  private static queues = new Map<string, Queue>();
  private static workers = new Map<string, Worker>();
  private static queueEvents = new Map<string, QueueEvents>();

  static createQueue<T = any>(name: string, options?: any): Queue<T> {
    if (this.queues.has(name)) {
      return this.queues.get(name)!;
    }

    const queue = new Queue<T>(name, {
      connection: this.connectionConfig,
      defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 50,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        ...options?.defaultJobOptions,
      },
    });

    this.queues.set(name, queue);
    return queue;
  }

  static createWorker<T = any>(
    name: string,
    processor: (job: any) => Promise<any>,
    options?: any
  ): Worker<T> {
    if (this.workers.has(name)) {
      throw new Error(`Worker ${name} already exists`);
    }

    const worker = new Worker<T>(
      name,
      async (job) => {
        try {
          logger.debug(`Processing job ${job.id} on queue ${name}`);
          const result = await processor(job);
          logger.debug(`Job ${job.id} completed successfully`);
          return result;
        } catch (error) {
          logger.error(`Job ${job.id} failed:`, error);
          throw error;
        }
      },
      {
        connection: this.connectionConfig,
        concurrency: options?.concurrency || 5,
      }
    );

    worker.on('completed', (job) => {
      logger.debug(`Job ${job.id} completed on queue ${name}`);
    });

    worker.on('failed', (job, error) => {
      logger.error(`Job ${job?.id} failed on queue ${name}:`, error);
    });

    this.workers.set(name, worker);
    return worker;
  }

  static createQueueEvents(name: string): QueueEvents {
    if (this.queueEvents.has(name)) {
      return this.queueEvents.get(name)!;
    }

    const events = new QueueEvents(name, {
      connection: this.connectionConfig,
    });

    events.on('completed', ({ jobId }) => {
      logger.debug(`Job ${jobId} completed on queue ${name}`);
    });

    events.on('failed', ({ jobId, failedReason }) => {
      logger.error(`Job ${jobId} failed on queue ${name}: ${failedReason}`);
    });

    this.queueEvents.set(name, events);
    return events;
  }

  static getQueue<T = any>(name: string): Queue<T> | undefined {
    return this.queues.get(name);
  }

  static async addJob<T = any>(
    queueName: string,
    data: T,
    options?: JobsOptions
  ): Promise<any> {
    const queue = this.getQueue<T>(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    return queue.add('job', data, options);
  }

  static async close(): Promise<void> {
    await Promise.all(
      Array.from(this.workers.values()).map((worker) => worker.close())
    );
    await Promise.all(
      Array.from(this.queues.values()).map((queue) => queue.close())
    );
    await Promise.all(
      Array.from(this.queueEvents.values()).map((events) => events.close())
    );
  }
}

export default RedisClient;
