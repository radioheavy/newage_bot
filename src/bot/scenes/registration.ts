import { SceneContext, Scene } from '@telegraf/scenes';
import { Context } from 'telegraf';
import { userService } from '../../services/userService.js';
import { i18n } from '../../services/i18n.js';
import { createBackKeyboard } from '../keyboards/inline.js';

export const registrationScene = new Scene<Context>('registration');

registrationScene.enter(async (ctx) => {
  const userId = (ctx as any).userId;

  await ctx.reply(
    '👤 Kayıt için adınızı girin:',
    {
      reply_markup: createBackKeyboard('registration:cancel'),
    }
  );

  (ctx.scene.state as any).step = 'firstName';
});

registrationScene.on('text', async (ctx) => {
  const state = ctx.scene.state as any;
  const text = ctx.message?.text;

  if (!text) return;

  if (state.step === 'firstName') {
    state.firstName = text;
    state.step = 'lastName';

    await ctx.reply('📝 Soyadınızı girin:');
  } else if (state.step === 'lastName') {
    state.lastName = text;

    const userId = (ctx as any).userId;

    await userService.logActivity(
      userId,
      'registration_completed',
      state
    );

    await ctx.reply('✅ Kayıt tamamlandı!', {
      reply_markup: createBackKeyboard('menu:main'),
    });

    await ctx.scene.leave();
  }
});

registrationScene.action('registration:cancel', async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.scene.leave();
});

registrationScene.on('message', async (ctx) => {
  await ctx.reply('Lütfen sadece metin gönderin.');
});
