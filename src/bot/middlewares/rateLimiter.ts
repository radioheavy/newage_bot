import { Context, Middleware } from 'telegraf';
import { rateLimiter } from '../../services/rateLimiter.js';
import { logger } from '../../infra/logger.js';

export const globalRateLimiterMiddleware: Middleware<Context> = async (ctx, next) => {
  if (!ctx.from || !ctx.chat) {
    return next();
  }

  const chatId = ctx.chat.id;
  const allowed = await rateLimiter.checkGlobalRate(chatId);

  if (!allowed) {
    await ctx.answerCbQuery('⚠️ Çok fazla istek. Lütfen bekleyin...', { show_alert: true });
    return;
  }

  return next();
};

export const userMessageRateLimiterMiddleware: Middleware<Context> = async (ctx, next) => {
  if (!ctx.from || !ctx.message || !ctx.message.text) {
    return next();
  }

  const allowed = await rateLimiter.checkUserMessageRate(ctx.from.id);

  if (!allowed) {
    await ctx.reply('⚠️ Mesaj gönderme hızınız sınırlandırıldı. Lütfen bekleyin.');
    return;
  }

  return next();
};

export const userCommandRateLimiterMiddleware: Middleware<Context> = async (ctx, next) => {
  if (!ctx.from || !ctx.message || !ctx.message.text) {
    return next();
  }

  const text = ctx.message.text;
  if (!text.startsWith('/')) {
    return next();
  }

  const command = text.split(' ')[0].substring(1);
  const result = await rateLimiter.checkUserCommandRate(ctx.from.id, command);

  if (!result.allowed) {
    await ctx.reply(`⚠️ Komut hızınız sınırlandırıldı. ${result.retryAfter} saniye sonra tekrar deneyin.`);
    return;
  }

  return next();
};

export const callbackQueryRateLimiterMiddleware: Middleware<Context> = async (ctx, next) => {
  if (!ctx.from || !ctx.callbackQuery) {
    return next();
  }

  const allowed = await rateLimiter.checkCallbackQueryRate(ctx.from.id);

  if (!allowed) {
    await ctx.answerCbQuery('⚠️ İşlem hızınız sınırlandırıldı', { show_alert: true });
    return;
  }

  return next();
};
