import { Context, Middleware } from 'telegraf';
import { logger } from '../../infra/logger.js';
import { metrics } from '../../services/metrics.js';
import { i18n } from '../../services/i18n.js';

export const errorHandlerMiddleware: Middleware<Context> = async (ctx, next) => {
  try {
    await next();
  } catch (error) {
    const errorId = generateErrorId();
    const traceId = (ctx as any).traceId || 'unknown';
    const userId = ctx.from?.id || 'unknown';
    const chatId = ctx.chat?.id || 'unknown';

    logger.error('Unhandled error in update:', {
      errorId,
      traceId,
      userId,
      chatId,
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
    });

    metrics.incrementError('unhandled', 'unknown');

    try {
      const user = (ctx as any).user;
      const lang = user?.settings?.language || 'tr';

      const errorMessage = lang === 'tr'
        ? `❌ Bir hata oluştu (Hata ID: ${errorId}). Lütfen /help komutu ile destek alın.`
        : `❌ An error occurred (Error ID: ${errorId}). Please get help with /help command.`;

      if (ctx.callbackQuery) {
        await ctx.answerCbQuery(errorMessage, { show_alert: true });
      } else if (ctx.message) {
        await ctx.reply(errorMessage);
      }
    } catch (replyError) {
      logger.error('Failed to send error message:', replyError);
    }
  }
};

export const gracefulErrorHandler = (error: Error) => {
  logger.error('Unhandled error:', {
    error: error.message,
    stack: error.stack,
  });

  process.exit(1);
};

function generateErrorId(): string {
  return Math.random().toString(36).substring(2, 15).toUpperCase();
}
