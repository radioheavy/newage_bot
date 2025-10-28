import { Context } from 'telegraf';
import { i18n } from '../../services/i18n.js';
import { createMainMenuKeyboard } from '../keyboards/inline.js';

export async function handleHelp(ctx: Context): Promise<void> {
  const user = (ctx as any).user;
  const keyboard = createMainMenuKeyboard(user?.settings?.language || 'tr');

  await ctx.reply(i18n.t('commands:help.message', { lng: user?.settings?.language || 'tr' }), {
    reply_markup: keyboard,
  });
}
