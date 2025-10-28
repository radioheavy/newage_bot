import { Context, Middleware } from 'telegraf';
import { userService } from '../../services/userService.js';
import { logger } from '../../infra/logger.js';

export const authMiddleware: Middleware<Context> = async (ctx, next) => {
  if (!ctx.from) {
    logger.warn('Update without from field');
    return next();
  }

  try {
    const user = await userService.getOrCreateUser(ctx.from);

    (ctx as any).user = user;
    (ctx as any).userId = user.id;
    (ctx as any).telegramUser = ctx.from;

    await userService.logActivity(
      user.id,
      'update_received',
      {
        updateType: getUpdateType(ctx),
        hasMessage: !!ctx.update?.message,
        hasCallbackQuery: !!ctx.update?.callback_query,
      },
      ctx.chat,
      getCommand(ctx)
    );

    return next();
  } catch (error) {
    logger.error('Auth middleware error:', error);
    return next();
  }
};

export const adminOnlyMiddleware: Middleware<Context> = async (ctx, next) => {
  if (!ctx.from) {
    return;
  }

  try {
    const isAdmin = await userService.isAdmin(ctx.from.id);

    if (!isAdmin) {
      await ctx.reply('❌ Bu işlem sadece yöneticiler için');
      return;
    }

    (ctx as any).isAdmin = true;
    return next();
  } catch (error) {
    logger.error('Admin check error:', error);
    return next();
  }
};

function getUpdateType(ctx: Context): string {
  if (ctx.update?.message?.text) return 'message';
  if (ctx.update?.callback_query) return 'callback_query';
  if (ctx.update?.inline_query) return 'inline_query';
  return 'unknown';
}

function getCommand(ctx: Context): string {
  if (ctx.update?.message?.text) {
    const text = ctx.update.message.text;
    if (text.startsWith('/')) {
      return text.split(' ')[0].substring(1);
    }
  }
  return 'none';
}
