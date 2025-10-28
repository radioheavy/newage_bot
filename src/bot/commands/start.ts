import { Context } from 'telegraf';
import { i18n } from '../../services/i18n.js';
import { userService } from '../../services/userService.js';
import { createMainMenuKeyboard } from '../keyboards/inline.js';
import { logger } from '../../infra/logger.js';

export async function handleStart(ctx: Context): Promise<void> {
  const user = (ctx as any).user;
  const startPayload = ctx.startPayload;

  if (startPayload) {
    try {
      await userService.useDeepLink(startPayload);
      await ctx.reply(i18n.t('commands:start.deeplink_welcome', { lng: user?.settings?.language || 'tr' }));
    } catch (error) {
      logger.warn('Deep link validation failed:', error);
    }
  }

  const keyboard = createMainMenuKeyboard(user?.settings?.language || 'tr');

  await ctx.reply(i18n.t('commands:start.message', { lng: user?.settings?.language || 'tr' }), {
    reply_markup: keyboard,
  });
}
