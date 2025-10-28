import { RateLimiterRedis, RateLimiterMemory } from 'rate-limiter-flexible';
import { redis } from '../infra/redis.js';
import { AppConfig } from '../infra/config.js';
import { logger } from '../infra/logger.js';

export class RateLimiterService {
  private globalLimiter: RateLimiterRedis | RateLimiterMemory;
  private userCommandLimiter: RateLimiterRedis | RateLimiterMemory;
  private userMessageLimiter: RateLimiterRedis | RateLimiterMemory;
  private callbackQueryLimiter: RateLimiterRedis | RateLimiterMemory;

  constructor() {
    const commonConfig = {
      keyPrefix: 'rl',
      points: AppConfig.rateLimit.requests,
      duration: AppConfig.rateLimit.window,
      execEvenly: true,
    };

    this.globalLimiter = new RateLimiterMemory({
      ...commonConfig,
      keyPrefix: 'global',
      points: 100,
      duration: 60,
    });

    this.userCommandLimiter = new RateLimiterRedis({
      ...commonConfig,
      storeClient: redis,
      keyPrefix: 'cmd',
    });

    this.userMessageLimiter = new RateLimiterRedis({
      ...commonConfig,
      storeClient: redis,
      keyPrefix: 'msg',
      points: 50,
    });

    this.callbackQueryLimiter = new RateLimiterRedis({
      ...commonConfig,
      storeClient: redis,
      keyPrefix: 'cb',
      points: 100,
    });

    logger.info('🔒 Rate limiter initialized');
  }

  async checkGlobalRate(chatId: number | string): Promise<boolean> {
    try {
      await this.globalLimiter.consume(chatId.toString());
      return true;
    } catch (rejRes) {
      const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
      logger.warn(
        `Rate limit exceeded for chat ${chatId}, retry in ${secs}s`,
        { remainingPoints: rejRes.remainingPoints, msBeforeNext: rejRes.msBeforeNext }
      );
      return false;
    }
  }

  async checkUserCommandRate(userId: number | string, command: string): Promise<{ allowed: boolean; retryAfter?: number }> {
    const key = `${userId}:${command}`;
    try {
      await this.userCommandLimiter.consume(key);
      return { allowed: true };
    } catch (rejRes) {
      const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
      logger.warn(
        `Command rate limit exceeded for user ${userId}, command: ${command}, retry in ${secs}s`,
        { remainingPoints: rejRes.remainingPoints, msBeforeNext: rejRes.msBeforeNext }
      );
      return { allowed: false, retryAfter: secs };
    }
  }

  async checkUserMessageRate(userId: number | string): Promise<boolean> {
    try {
      await this.userMessageLimiter.consume(userId.toString());
      return true;
    } catch (rejRes) {
      const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
      logger.warn(
        `Message rate limit exceeded for user ${userId}, retry in ${secs}s`,
        { remainingPoints: rejRes.remainingPoints, msBeforeNext: rejRes.msBeforeNext }
      );
      return false;
    }
  }

  async checkCallbackQueryRate(userId: number | string): Promise<boolean> {
    try {
      await this.callbackQueryLimiter.consume(userId.toString());
      return true;
    } catch (rejRes) {
      const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
      logger.warn(
        `Callback query rate limit exceeded for user ${userId}, retry in ${secs}s`,
        { remainingPoints: rejRes.remainingPoints, msBeforeNext: rejRes.msBeforeNext }
      );
      return false;
    }
  }

  async getUserRateStatus(userId: number | string, command: string) {
    const res = await this.userCommandLimiter.get(`${userId}:${command}`);
    return res;
  }
}

export const rateLimiter = new RateLimiterService();
export default RateLimiterService;
