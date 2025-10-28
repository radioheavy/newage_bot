import { RateLimiterService } from '../../src/services/rateLimiter';
import { RateLimiterMemory } from 'rate-limiter-flexible';

jest.mock('rate-limiter-flexible', () => {
  return {
    RateLimiterMemory: jest.fn().mockImplementation(() => ({
      consume: jest.fn().mockResolvedValue(true),
      get: jest.fn().mockResolvedValue({ remainingPoints: 10 }),
    })),
    RateLimiterRedis: jest.fn().mockImplementation(() => ({
      consume: jest.fn().mockResolvedValue(true),
      get: jest.fn().mockResolvedValue({ remainingPoints: 10 }),
    })),
  };
});

describe('RateLimiterService', () => {
  let rateLimiterService: RateLimiterService;

  beforeEach(() => {
    rateLimiterService = new RateLimiterService();
    jest.clearAllMocks();
  });

  describe('checkGlobalRate', () => {
    it('should allow request when under limit', async () => {
      const result = await rateLimiterService.checkGlobalRate('chat123');

      expect(result).toBe(true);
    });

    it('should block request when over limit', async () => {
      const mockReject = {
        msBeforeNext: 5000,
        remainingPoints: 0,
      };

      (RateLimiterMemory as jest.Mock).mockImplementation(() => ({
        consume: jest.fn().mockRejectedValue(mockReject),
      }));

      const rateLimiter = new RateLimiterService();
      const result = await rateLimiter.checkGlobalRate('chat123');

      expect(result).toBe(false);
    });
  });

  describe('checkUserCommandRate', () => {
    it('should allow command when under limit', async () => {
      const result = await rateLimiterService.checkUserCommandRate('user123', 'start');

      expect(result).toEqual({ allowed: true });
    });

    it('should block command when over limit', async () => {
      const mockReject = {
        msBeforeNext: 60000,
        remainingPoints: 0,
      };

      const RateLimiterRedisMock = jest.fn().mockImplementation(() => ({
        consume: jest.fn().mockRejectedValue(mockReject),
      }));

      (RateLimiterRedisMock as any).get = jest.fn().mockResolvedValue(mockReject);

      const rateLimiter = new RateLimiterService();
      const result = await rateLimiter.checkUserCommandRate('user123', 'start');

      expect(result).toEqual({ allowed: false, retryAfter: 60 });
    });
  });

  describe('checkUserMessageRate', () => {
    it('should allow message when under limit', async () => {
      const result = await rateLimiterService.checkUserMessageRate('user123');

      expect(result).toBe(true);
    });
  });

  describe('checkCallbackQueryRate', () => {
    it('should allow callback when under limit', async () => {
      const result = await rateLimiterService.checkCallbackQueryRate('user123');

      expect(result).toBe(true);
    });
  });
});
