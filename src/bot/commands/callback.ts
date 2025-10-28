import { Context } from 'telegraf';

export async function handleCallbackQuery(ctx: Context): Promise<void> {
  const query = ctx.callbackQuery;
  const data = query?.data;

  if (!data) return;

  const [action, subAction] = data.split(':');

  switch (action) {
    case 'menu':
      await handleMenuNavigation(ctx, subAction);
      break;
    case 'settings':
      await handleSettingsAction(ctx, subAction);
      break;
    default:
      await ctx.answerCbQuery('❌ Bilinmeyen işlem');
  }
}

async function handleMenuNavigation(ctx: Context, subAction: string | undefined): Promise<void> {
  switch (subAction) {
    case 'main':
      await ctx.answerCbQuery();
      await ctx.editMessageText('📋 Ana Menü', {
        reply_markup: undefined,
      });
      break;
    default:
      await ctx.answerCbQuery('❌ Bilinmeyen menü');
  }
}

async function handleSettingsAction(ctx: Context, subAction: string | undefined): Promise<void> {
  switch (subAction) {
    default:
      await ctx.answerCbQuery('❌ Bilinmeyen ayar');
  }
}
