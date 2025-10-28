import { Context, Middleware } from 'telegraf';
import { metrics } from '../../services/metrics.js';
import { logger } from '../../infra/logger.js';

export const telemetryMiddleware: Middleware<Context> = async (ctx, next) => {
  const startTime = Date.now();
  const updateId = ctx.update?.update_id || 'unknown';
  const userId = ctx.from?.id || 'unknown';
  const chatId = ctx.chat?.id || 'unknown';

  const traceId = `${updateId}-${userId}-${Date.now()}`;

  (ctx as any).traceId = traceId;
  (ctx as any).startTime = startTime;

  const updateType = getUpdateType(ctx);

  try {
    await next();

    const duration = (Date.now() - startTime) / 1000;
    metrics.observeLatency(updateType, getCommand(ctx), duration);

    logger.debug('Update processed', {
      traceId,
      updateId,
      userId,
      chatId,
      type: updateType,
      duration,
    });
  } catch (error) {
    metrics.incrementError(updateType, getCommand(ctx));

    logger.error('Update processing failed', {
      traceId,
      updateId,
      userId,
      chatId,
      type: updateType,
      error: error instanceof Error ? error.message : error,
    });

    throw error;
  }
};

function getUpdateType(ctx: Context): string {
  if (ctx.update?.message?.text) return 'message';
  if (ctx.update?.callback_query) return 'callback_query';
  if (ctx.update?.inline_query) return 'inline_query';
  if (ctx.update?.chosen_inline_result) return 'chosen_inline_result';
  if (ctx.update?.pre_checkout_query) return 'pre_checkout_query';
  if (ctx.update?.message?.photo) return 'photo';
  if (ctx.update?.message?.video) return 'video';
  if (ctx.update?.message?.document) return 'document';
  return 'unknown';
}

function getCommand(ctx: Context): string {
  if (ctx.update?.message?.text) {
    const text = ctx.update.message.text;
    if (text.startsWith('/')) {
      return text.split(' ')[0].substring(1);
    }
  }
  if (ctx.update?.callback_query) {
    return 'callback';
  }
  return 'none';
}
