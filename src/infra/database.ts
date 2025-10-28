import { PrismaClient } from '@prisma/client';
import { AppConfig } from './config.js';

class Database {
  private static instance: PrismaClient;

  static getInstance(): PrismaClient {
    if (!Database.instance) {
      Database.instance = new PrismaClient({
        log: AppConfig.isDev ? ['query', 'error', 'warn'] : ['error'],
        errorFormat: 'pretty',
      });

      Database.instance.$connect().then(() => {
        console.log('📦 Database connected successfully');
      }).catch((error) => {
        console.error('❌ Database connection failed:', error);
        process.exit(1);
      });
    }

    return Database.instance;
  }

  static async disconnect(): Promise<void> {
    if (Database.instance) {
      await Database.instance.$disconnect();
      console.log('📦 Database disconnected');
    }
  }

  static async healthCheck(): Promise<boolean> {
    try {
      await Database.instance.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      console.error('❌ Database health check failed:', error);
      return false;
    }
  }
}

export const db = Database.getInstance();
export default Database;
