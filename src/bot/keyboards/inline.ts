import { InlineKeyboardMarkup } from 'telegraf/types';

export interface KeyboardButton {
  text: string;
  callback_data?: string;
  url?: string;
  login_url?: any;
  switch_inline_query?: string;
  switch_inline_query_current_chat?: string;
  callback_game?: any;
  pay?: boolean;
}

export class InlineKeyboardBuilder {
  private keyboard: KeyboardButton[][] = [];

  addButton(text: string, callbackData?: string, options?: Partial<KeyboardButton>): this {
    const button: KeyboardButton = {
      text,
      callback_data: callbackData,
      ...options,
    };

    if (!this.keyboard[this.keyboard.length - 1]) {
      this.keyboard.push([]);
    }
    this.keyboard[this.keyboard.length - 1].push(button);
    return this;
  }

  addRow(): this {
    this.keyboard.push([]);
    return this;
  }

  addButtonRow(buttons: Array<{ text: string; callback_data?: string }>): this {
    this.keyboard.push(buttons.map(btn => ({ text: btn.text, callback_data: btn.callback_data })));
    return this;
  }

  addUrlButton(text: string, url: string): this {
    return this.addButton(text, undefined, { url });
  }

  addSwitchInlineButton(text: string, query?: string): this {
    return this.addButton(text, undefined, { switch_inline_query: query });
  }

  addPayButton(text: string): this {
    return this.addButton(text, undefined, { pay: true });
  }

  build(): InlineKeyboardMarkup {
    return {
      inline_keyboard: this.keyboard,
    };
  }

  static create(): InlineKeyboardBuilder {
    return new InlineKeyboardBuilder();
  }
}

export function createMainMenuKeyboard(lang: string = 'tr'): InlineKeyboardMarkup {
  const buttons: Array<{ text: string; callback_data: string }> = [
    { text: lang === 'tr' ? '📁 Medya Dosyaları' : '📁 Media Files', callback_data: 'menu:media' },
    { text: lang === 'tr' ? '💰 Ödemeler' : '💰 Payments', callback_data: 'menu:payments' },
    { text: lang === 'tr' ? '👤 Profil' : '👤 Profile', callback_data: 'menu:profile' },
    { text: lang === 'tr' ? '⚙️ Ayarlar' : '⚙️ Settings', callback_data: 'menu:settings' },
  ];

  return InlineKeyboardBuilder.create()
    .addButtonRow(buttons.slice(0, 2))
    .addButtonRow(buttons.slice(2, 4))
    .addButtonRow([{ text: lang === 'tr' ? '❓ Yardım' : '❓ Help', callback_data: 'menu:help' }])
    .build();
}

export function createSettingsKeyboard(currentLang: string, notifications: boolean): InlineKeyboardMarkup {
  return InlineKeyboardBuilder.create()
    .addButtonRow([
      { text: currentLang === 'tr' ? '🇹🇷 Türkçe' : '🇹🇷 Turkish', callback_data: 'settings:lang:tr' },
      { text: currentLang === 'tr' ? '🇺🇸 English' : '🇺🇸 İngilizce', callback_data: 'settings:lang:en' },
    ])
    .addButtonRow([
      {
        text: currentLang === 'tr'
          ? `🔔 Bildirimler: ${notifications ? 'Açık' : 'Kapalı'}`
          : `🔔 Notifications: ${notifications ? 'On' : 'Off'}`,
        callback_data: 'settings:notifications',
      },
    ])
    .addButtonRow([{ text: '⬅️ Geri', callback_data: 'menu:main' }])
    .build();
}

export function createBackKeyboard(callbackData: string = 'menu:main'): InlineKeyboardMarkup {
  return InlineKeyboardBuilder.create()
    .addButtonRow([{ text: '⬅️ Geri / Back', callback_data: callbackData }])
    .build();
}

export function createConfirmKeyboard(
  confirmCallback: string,
  cancelCallback: string,
  lang: string = 'tr'
): InlineKeyboardMarkup {
  return InlineKeyboardBuilder.create()
    .addButtonRow([
      { text: lang === 'tr' ? '✅ Onayla' : '✅ Confirm', callback_data: confirmCallback },
      { text: lang === 'tr' ? '❌ İptal' : '❌ Cancel', callback_data: cancelCallback },
    ])
    .build();
}
