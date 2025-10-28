import { Context } from 'telegraf';
import { i18n } from '../../services/i18n.js';
import { userService } from '../../services/userService.js';
import { createSettingsKeyboard } from '../keyboards/inline.js';

export async function handleSettings(ctx: Context): Promise<void> {
  const user = (ctx as any).user;
  const userId = (ctx as any).userId;
  const settings = await userService.getUserSettings(userId);

  const keyboard = createSettingsKeyboard(settings?.language || 'tr', settings?.notifications || false);

  await ctx.reply(i18n.t('commands:settings.title', { lng: settings?.language || 'tr' }), {
    reply_markup: keyboard,
  });
}

export async function handleSettingsCallback(ctx: Context): Promise<void> {
  const user = (ctx as any).user;
  const userId = (ctx as any).userId;
  const query = ctx.callbackQuery;
  const data = query?.data;

  if (!data) return;

  const settings = await userService.getUserSettings(userId);

  if (data.startsWith('settings:lang:')) {
    const lang = data.split(':')[2];
    await userService.updateUserSettings(userId, { language: lang });
    await ctx.answerCbQuery(i18n.t('commands:settings.language_updated', { lang, lng: lang }));

    await ctx.editMessageText(
      i18n.t('commands:settings.title', { lng: lang }),
      {
        reply_markup: createSettingsKeyboard(lang, settings?.notifications || false),
      }
    );
  } else if (data === 'settings:notifications') {
    const newStatus = !(settings?.notifications || false);
    await userService.updateUserSettings(userId, { notifications: newStatus });
    const lang = settings?.language || 'tr';
    await ctx.answerCbQuery(i18n.t('commands:settings.notifications_updated', {
      status: newStatus ? 'açık' : 'kapalı',
      lng: lang,
    }));

    await ctx.editMessageReplyMarkup(
      createSettingsKeyboard(lang, newStatus)
    );
  }
}
