import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import en from '../locales/en.json';
import hr from '../locales/hr.json';
import { getLanguage, setLanguage } from '../services/preferencesService';

const resources = { en: { translation: en }, hr: { translation: hr } } as const;

export const SUPPORTED_LANGUAGES = Object.keys(resources) as SupportedLanguage[];
export type SupportedLanguage = keyof typeof resources;

export const APP_LANGUAGE_OPTIONS = [
  'en',
  'hr',
  'de',
  'es',
  'fr',
  'it',
  'sl',
  'pt',
  'nl',
  'pl',
  'cs',
  'sv',
  'da',
  'fi',
  'tr',
  'ar',
  'hi',
  'ja',
  'ko',
  'zh',
] as const;
export type AppLanguage = (typeof APP_LANGUAGE_OPTIONS)[number];

export const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  en: 'English',
  hr: 'Hrvatski',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  it: 'Italiano',
  sl: 'Slovenščina',
  pt: 'Português',
  nl: 'Nederlands',
  pl: 'Polski',
  cs: 'Čeština',
  sv: 'Svenska',
  da: 'Dansk',
  fi: 'Suomi',
  tr: 'Türkçe',
  ar: 'العربية',
  hi: 'हिन्दी',
  ja: '日本語',
  ko: '한국어',
  zh: '中文',
};

function normalizeLanguageCode(language: string | null | undefined): string {
  if (!language) {
    return 'en';
  }
  const normalized = language.trim().toLowerCase();
  if (!normalized) {
    return 'en';
  }
  return normalized.split(/[-_]/)[0] || 'en';
}

function getDeviceLanguage(): AppLanguage {
  const deviceLang = normalizeLanguageCode(getLocales()[0]?.languageCode ?? 'en');
  return (APP_LANGUAGE_OPTIONS as readonly string[]).includes(deviceLang)
    ? (deviceLang as AppLanguage)
    : 'en';
}

function toI18nLanguage(language: string): SupportedLanguage {
  const normalized = normalizeLanguageCode(language);
  return SUPPORTED_LANGUAGES.includes(normalized as SupportedLanguage)
    ? (normalized as SupportedLanguage)
    : 'en';
}

export async function applyLanguagePreference(language: string): Promise<void> {
  const normalized = normalizeLanguageCode(language);
  await setLanguage(normalized);
  if (i18n.isInitialized) {
    await i18n.changeLanguage(toI18nLanguage(normalized));
  }
}

export async function initI18n(): Promise<void> {
  const persisted = await getLanguage();
  const preferred = persisted ?? getDeviceLanguage();
  const normalizedPreferred = normalizeLanguageCode(preferred);
  const lng = toI18nLanguage(normalizedPreferred);

  await i18n.use(initReactI18next).init({
    resources,
    lng,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    compatibilityJSON: 'v4',
  });

  await setLanguage(normalizedPreferred);
}

export default i18n;
