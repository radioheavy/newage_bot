import { Telegraf, Context } from 'telegraf';
import { AppConfig } from '../infra/config.js';
import { logger } from '../infra/logger.js';
import { metrics } from '../services/metrics.js';
import { i18n } from '../services/i18n.js';
import { telemetryMiddleware } from './middlewares/telemetry.js';
import { authMiddleware } from './middlewares/auth.js';
import {
  globalRateLimiterMiddleware,
  userCommandRateLimiterMiddleware,
  callbackQueryRateLimiterMiddleware,
} from './middlewares/rateLimiter.js';
import { errorHandlerMiddleware } from './middlewares/errorHandler.js';
import { registerCommands } from './commands/index.js';
import { registerScenes } from './scenes/index.js';
import { registerInlineHandlers } from './inline/index.js';

export class BotApp {
  private bot: Telegraf<Context>;
  private initialized = false;

  constructor() {
    this.bot = new Telegraf(AppConfig.bot.token);

    this.setupMiddlewares();
  }

  private setupMiddlewares(): void {
    this.bot.use(telemetryMiddleware);
    this.bot.use(errorHandlerMiddleware);

    this.bot.use(globalRateLimiterMiddleware);
    this.bot.use(userCommandRateLimiterMiddleware);
    this.bot.use(callbackQueryRateLimiterMiddleware);

    this.bot.use(authMiddleware);

    metrics.initialize();
  }

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    await i18n.initialize();

    registerCommands(this.bot);
    registerScenes(this.bot);
    registerInlineHandlers(this.bot);

    this.setupErrorHandling();

    this.initialized = true;
    logger.info('✅ Bot initialized successfully');
  }

  private setupErrorHandling(): void {
    this.bot.catch((err, ctx) => {
      logger.error('Bot caught error:', {
        error: err.message,
        update: ctx.update?.update_id,
      });
    });

    process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled Rejection:', reason);
    });

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });
  }

  async launch(): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    if (AppConfig.isProd) {
      await this.launchWebhook();
    } else {
      await this.launchLongPolling();
    }
  }

  private async launchWebhook(): Promise<void> {
    if (!AppConfig.bot.webhookUrl) {
      logger.error('Webhook URL not configured');
      process.exit(1);
    }

    this.bot.telegram.setWebhook(AppConfig.bot.webhookUrl, {
      secret_token: AppConfig.bot.webhookSecret,
    });

    logger.info(`🔗 Bot webhook set: ${AppConfig.bot.webhookUrl}`);
  }

  private async launchLongPolling(): Promise<void> {
    await this.bot.launch();
    logger.info('🚀 Bot started with long polling');
  }

  async stop(): Promise<void> {
    await this.bot.stop('SIGTERM');
    logger.info('🛑 Bot stopped');
  }

  getBot(): Telegraf<Context> {
    return this.bot;
  }
}

export const botApp = new BotApp();
export default BotApp;
