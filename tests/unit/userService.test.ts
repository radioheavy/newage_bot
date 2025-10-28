import { UserService } from '../../src/services/userService';
import { db } from '../../src/infra/database';

jest.mock('../../src/infra/database', () => ({
  db: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    activityLog: {
      create: jest.fn(),
    },
    adminUser: {
      findUnique: jest.fn(),
    },
    deepLink: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

describe('UserService', () => {
  let userService: UserService;

  beforeEach(() => {
    userService = new UserService();
    jest.clearAllMocks();
  });

  describe('getOrCreateUser', () => {
    it('should create a new user when user does not exist', async () => {
      const mockUser = {
        id: '1',
        telegramId: BigInt(123456789),
        username: 'testuser',
        firstName: 'Test',
        languageCode: 'tr',
        settings: { language: 'tr' },
      };

      (db.user.findUnique as jest.Mock).mockResolvedValue(null);
      (db.user.create as jest.Mock).mockResolvedValue(mockUser);

      const result = await userService.getOrCreateUser({
        id: 123456789,
        username: 'testuser',
        first_name: 'Test',
        language_code: 'tr',
        is_bot: false,
      });

      expect(result).toEqual(mockUser);
      expect(db.user.create).toHaveBeenCalledWith({
        data: {
          telegramId: BigInt(123456789),
          username: 'testuser',
          firstName: 'Test',
          languageCode: 'tr',
          isBot: false,
          settings: {
            create: {
              language: 'tr',
              notifications: true,
              privacyMode: false,
              timezone: 'UTC',
            },
          },
        },
        include: {
          settings: true,
        },
      });
    });

    it('should return existing user when user exists', async () => {
      const mockUser = {
        id: '1',
        telegramId: BigInt(123456789),
        username: 'testuser',
        firstName: 'Test',
        languageCode: 'tr',
        settings: { language: 'tr' },
      };

      (db.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (db.user.update as jest.Mock).mockResolvedValue(mockUser);

      const result = await userService.getOrCreateUser({
        id: 123456789,
        username: 'testuser',
        first_name: 'Test',
        language_code: 'tr',
        is_bot: false,
      });

      expect(result).toEqual(mockUser);
      expect(db.user.update).toHaveBeenCalled();
    });
  });

  describe('isAdmin', () => {
    it('should return true for admin user', async () => {
      const mockAdmin = {
        telegramId: BigInt(123456789),
        role: 'ADMIN',
        isActive: true,
      };

      (db.adminUser.findUnique as jest.Mock).mockResolvedValue(mockAdmin);

      const result = await userService.isAdmin(123456789);

      expect(result).toBe(true);
    });

    it('should return false for non-admin user', async () => {
      (db.adminUser.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await userService.isAdmin(123456789);

      expect(result).toBe(false);
    });
  });

  describe('createDeepLink', () => {
    it('should create a deep link', async () => {
      const mockDeepLink = {
        token: 'mock-token',
        type: 'invite',
        payload: { userId: '123' },
        expiresAt: new Date(Date.now() + 86400000),
      };

      (db.deepLink.create as jest.Mock).mockResolvedValue(mockDeepLink);

      const result = await userService.createDeepLink('invite', { userId: '123' }, 86400);

      expect(result).toBe('mock-token');
      expect(db.deepLink.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          type: 'invite',
          payload: { userId: '123' },
        }),
      });
    });
  });
});
