import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),

  BOT_TOKEN: z.string().min(1, 'BOT_TOKEN is required'),
  WEBHOOK_SECRET: z.string().min(1, 'WEBHOOK_SECRET is required'),
  WEBHOOK_URL: z.string().url().optional(),
  PORT: z.string().transform(Number).default('3000'),

  DATABASE_URL: z.string().url('Invalid DATABASE_URL'),

  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.string().transform(Number).default('6379'),
  REDIS_PASSWORD: z.string().optional(),

  AWS_REGION: z.string().default('us-east-1'),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  S3_BUCKET_NAME: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),

  ADMIN_USER_IDS: z.string().optional(),
  PAYMENT_PROVIDER_TOKEN: z.string().optional(),

  RATE_LIMIT_REQUESTS: z.string().transform(Number).default('30'),
  RATE_LIMIT_WINDOW: z.string().transform(Number).default('60'),

  OTEL_SERVICE_NAME: z.string().default('newage-bot'),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().optional(),
  OTEL_EXPORTER_OTLP_HEADERS: z.string().optional(),
});

const config = envSchema.parse(process.env);

export const AppConfig = {
  env: config.NODE_ENV,
  isDev: config.NODE_ENV === 'development',
  isProd: config.NODE_ENV === 'production',
  isTest: config.NODE_ENV === 'test',
  logLevel: config.LOG_LEVEL,

  bot: {
    token: config.BOT_TOKEN,
    webhookSecret: config.WEBHOOK_SECRET,
    webhookUrl: config.WEBHOOK_URL,
    port: config.PORT,
  },

  database: {
    url: config.DATABASE_URL,
  },

  redis: {
    host: config.REDIS_HOST,
    port: config.REDIS_PORT,
    password: config.REDIS_PASSWORD,
  },

  aws: {
    region: config.AWS_REGION,
    accessKeyId: config.AWS_ACCESS_KEY_ID,
    secretAccessKey: config.AWS_SECRET_ACCESS_KEY,
    bucketName: config.S3_BUCKET_NAME,
    endpoint: config.S3_ENDPOINT,
  },

  admin: {
    userIds: config.ADMIN_USER_IDS
      ? config.ADMIN_USER_IDS.split(',').map((id) => id.trim())
      : [],
  },

  payments: {
    providerToken: config.PAYMENT_PROVIDER_TOKEN,
  },

  rateLimit: {
    requests: config.RATE_LIMIT_REQUESTS,
    window: config.RATE_LIMIT_WINDOW,
  },

  otel: {
    serviceName: config.OTEL_SERVICE_NAME,
    exporterOtlpEndpoint: config.OTEL_EXPORTER_OTLP_ENDPOINT,
    exporterOtlpHeaders: config.OTEL_EXPORTER_OTLP_HEADERS,
  },
};

export type AppConfig = typeof AppConfig;
