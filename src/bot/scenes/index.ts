import { Telegraf, Context } from 'telegraf';
import { Stage } from '@telegraf/scenes';
import { registrationScene } from './registration.js';

export function registerScenes(bot: Telegraf<Context>): void {
  const stage = new Stage<Context>([registrationScene]);

  bot.use(stage.middleware());

  bot.command('register', async (ctx) => {
    await ctx.scene.enter('registration');
  });

  bot.action('scene:registration', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.scene.enter('registration');
  });

  bot.action('scene:leave', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.scene.leave();
  });

  bot.on('message', async (ctx, next) => {
    const scene = ctx.scene;

    if (scene?.current) {
      await scene.reenter();
    } else {
      await next();
    }
  });

  logger.info('✅ Scenes registered');
}

import { logger } from '../../infra/logger.js';
