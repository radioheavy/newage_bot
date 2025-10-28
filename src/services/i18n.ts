import i18next from 'i18next';
import Backend from 'i18next-fs-backend';
import { resolve } from 'path';
import { logger } from '../infra/logger.js';

class I18nService {
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      await i18next.use(Backend).init({
        lng: 'tr',
        fallbackLng: 'tr',
        supportedLngs: ['tr', 'en'],
        ns: ['common', 'errors', 'commands'],
        defaultNS: 'common',
        backend: {
          loadPath: resolve('./src/locales/{{lng}}/{{ns}}.json'),
        },
        interpolation: {
          escapeValue: false,
        },
        debug: false,
      });

      this.initialized = true;
      logger.info('🌐 i18n initialized');
    } catch (error) {
      logger.error('❌ Failed to initialize i18n:', error);
      throw error;
    }
  }

  t(key: string, options?: any): string {
    if (!this.initialized) {
      return key;
    }
    return i18next.t(key, options);
  }

  changeLanguage(lang: string): Promise<string[]> {
    if (!this.initialized) {
      return Promise.reject(new Error('i18n not initialized'));
    }
    return i18next.changeLanguage(lang);
  }

  getLanguage(): string {
    return i18next.language;
  }
}

export const i18n = new I18nService();
export default I18nService;
