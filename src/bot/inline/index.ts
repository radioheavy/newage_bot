import { Telegraf, Context } from 'telegraf';
import { InlineQueryResult } from 'telegraf/types';

export function registerInlineHandlers(bot: Telegraf<Context>): void {
  bot.on('inline_query', handleInlineQuery);
  bot.on('chosen_inline_result', handleChosenInlineResult);

  logger.info('✅ Inline handlers registered');
}

async function handleInlineQuery(ctx: Context): Promise<void> {
  const query = ctx.inlineQuery.query;
  const offset = parseInt(ctx.inlineQuery.offset || '0');

  if (!query) {
    await ctx.answerInlineQuery([]);
    return;
  }

  const results: InlineQueryResult[] = [
    {
      type: 'article',
      id: '1',
      title: `Sonuç: ${query}`,
      description: `Arama sonucu için açıklama`,
      input_message_content: {
        message_text: `Arama sonucu: ${query}`,
      },
    },
  ];

  await ctx.answerInlineQuery(results, {
    cache_time: 0,
    next_offset: offset.toString(),
  });
}

async function handleChosenInlineResult(ctx: Context): Promise<void> {
  const result = ctx.chosenInlineResult;
  const user = (ctx as any).user;
  const userId = (ctx as any).userId;

  if (!result || !user) return;

  await userService.logActivity(
    userId,
    'inline_result_chosen',
    {
      resultId: result.result_id,
      query: result.query,
    }
  );

  logger.info(`Inline result chosen: ${result.result_id} by user ${userId}`);
}

import { userService } from '../../services/userService.js';
import { logger } from '../../infra/logger.js';
