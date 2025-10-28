import { db } from '../infra/database.js';
import { User as TelegramUser, Chat } from 'telegraf/types';
import { logger } from '../infra/logger.js';

export class UserService {
  async getOrCreateUser(telegramUser: TelegramUser): Promise<any> {
    try {
      let user = await db.user.findUnique({
        where: { telegramId: BigInt(telegramUser.id) },
        include: {
          settings: true,
        },
      });

      if (!user) {
        user = await db.user.create({
          data: {
            telegramId: BigInt(telegramUser.id),
            username: telegramUser.username,
            firstName: telegramUser.first_name,
            lastName: telegramUser.last_name,
            languageCode: telegramUser.language_code,
            isBot: telegramUser.is_bot,
            isPremium: (telegramUser as any).is_premium || false,
            settings: {
              create: {
                language: telegramUser.language_code || 'tr',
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

        logger.info(`New user created: ${telegramUser.id} (${telegramUser.username})`);
      } else {
        user = await db.user.update({
          where: { id: user.id },
          data: {
            username: telegramUser.username,
            firstName: telegramUser.first_name,
            lastName: telegramUser.last_name,
            languageCode: telegramUser.language_code,
            isPremium: (telegramUser as any).is_premium || false,
          },
          include: {
            settings: true,
          },
        });
      }

      return user;
    } catch (error) {
      logger.error('Error in getOrCreateUser:', error);
      throw error;
    }
  }

  async updateUserSettings(userId: string, settings: {
    language?: string;
    notifications?: boolean;
    privacyMode?: boolean;
    timezone?: string;
  }): Promise<any> {
    try {
      const user = await db.user.update({
        where: { id: userId },
        data: {
          settings: {
            upsert: {
              create: settings,
              update: settings,
            },
          },
        },
        include: {
          settings: true,
        },
      });

      return user.settings;
    } catch (error) {
      logger.error('Error updating user settings:', error);
      throw error;
    }
  }

  async getUserSettings(userId: string): Promise<any> {
    try {
      const user = await db.user.findUnique({
        where: { id: userId },
        include: {
          settings: true,
        },
      });

      return user?.settings;
    } catch (error) {
      logger.error('Error getting user settings:', error);
      throw error;
    }
  }

  async logActivity(
    userId: string,
    action: string,
    metadata?: any,
    chat?: Chat,
    command?: string,
    scene?: string
  ): Promise<void> {
    try {
      await db.activityLog.create({
        data: {
          userId,
          action,
          command,
          scene,
          metadata,
          ipAddress: undefined,
        },
      });
    } catch (error) {
      logger.error('Error logging activity:', error);
    }
  }

  async isAdmin(telegramId: number): Promise<boolean> {
    try {
      const admin = await db.adminUser.findUnique({
        where: { telegramId: BigInt(telegramId) },
      });

      return !!admin && admin.isActive;
    } catch (error) {
      logger.error('Error checking admin status:', error);
      return false;
    }
  }

  async getAdminRole(telegramId: number): Promise<string | null> {
    try {
      const admin = await db.adminUser.findUnique({
        where: { telegramId: BigInt(telegramId) },
      });

      return admin?.role || null;
    } catch (error) {
      logger.error('Error getting admin role:', error);
      return null;
    }
  }

  async createDeepLink(
    type: string,
    payload?: any,
    expiresIn: number = 86400
  ): Promise<string> {
    try {
      const token = this.generateToken();
      const expiresAt = new Date(Date.now() + expiresIn * 1000);

      const deepLink = await db.deepLink.create({
        data: {
          token,
          type,
          payload,
          expiresAt,
        },
      });

      return deepLink.token;
    } catch (error) {
      logger.error('Error creating deep link:', error);
      throw error;
    }
  }

  async useDeepLink(token: string): Promise<any> {
    try {
      const deepLink = await db.deepLink.findUnique({
        where: { token },
      });

      if (!deepLink) {
        throw new Error('Deep link not found');
      }

      if (deepLink.used) {
        throw new Error('Deep link already used');
      }

      if (deepLink.expiresAt < new Date()) {
        throw new Error('Deep link expired');
      }

      await db.deepLink.update({
        where: { token },
        data: {
          used: true,
          usedAt: new Date(),
        },
      });

      return deepLink;
    } catch (error) {
      logger.error('Error using deep link:', error);
      throw error;
    }
  }

  private generateToken(): string {
    return Buffer.from(
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15)
    ).toString('base64url');
  }

  async getUserStats(userId: string) {
    try {
      const [paymentCount, mediaCount, activityCount] = await Promise.all([
        db.payment.count({ where: { userId } }),
        db.mediaFile.count({ where: { userId } }),
        db.activityLog.count({ where: { userId } }),
      ]);

      return {
        paymentCount,
        mediaCount,
        activityCount,
      };
    } catch (error) {
      logger.error('Error getting user stats:', error);
      throw error;
    }
  }
}

export const userService = new UserService();
export default UserService;
