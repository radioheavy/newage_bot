import { Telegraf, Context } from 'telegraf';
import { handleStart } from './start.js';
import { handleHelp } from './help.js';
import { handleMenu } from './menu.js';
import { handleSettings, handleSettingsCallback } from './settings.js';
import { handleCallbackQuery } from './callback.js';

export function registerCommands(bot: Telegraf<Context>): void {
  bot.start(handleStart);
  bot.help(handleHelp);
  bot.command('menu', handleMenu);
  bot.command('settings', handleSettings);
  bot.command('ayarlar', handleSettings);

  bot.action(/^settings:/, handleSettingsCallback);
  bot.action(/^menu:/, handleCallbackQuery);

  bot.command('stats', handleStats);
  bot.command('backup', handleBackup);

  logger.info('✅ Commands registered');
}

async function handleStats(ctx: Context): Promise<void> {
  const user = (ctx as any).user;
  const userId = (ctx as any).userId;

  if (!user?.isAdmin) {
    await ctx.reply('❌ Bu komut sadece yöneticiler için');
    return;
  }

  const stats = await getBotStats();
  await ctx.reply(`📊 Bot İstatistikleri:\n\n${stats}`);
}

async function handleBackup(ctx: Context): Promise<void> {
  const user = (ctx as any).user;
  const userId = (ctx as any).userId;

  if (!user?.isAdmin) {
    await ctx.reply('❌ Bu komut sadece yöneticiler için');
    return;
  }

  await ctx.reply('📦 Yedekleme başlatılıyor...');
}

async function handleCallbackQuery(ctx: Context): Promise<void> {
  const query = ctx.callbackQuery;
  const data = query?.data;

  if (!data) return;

  const [action, subAction] = data.split(':');

  switch (action) {
    case 'menu':
      await handleMenu(ctx);
      break;
    case 'settings':
      await handleSettings(ctx);
      break;
    default:
      await ctx.answerCbQuery('❌ Bilinmeyen işlem');
  }
}

async function getBotStats(): Promise<string> {
  return `
👥 Aktif Kullanıcılar: 0
📨 Toplam Mesaj: 0
💰 Ödemeler: 0
📁 Medya Dosyaları: 0
⚡ Queue İşleri: 0
  `.trim();
}

import { logger } from '../../infra/logger.js';
