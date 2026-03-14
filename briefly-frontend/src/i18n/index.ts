import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en.json';
import hr from '../locales/hr.json';
import { getLanguage, setLanguage } from '../services/preferencesService';
import { getOrCreateDynamicLanguagePack } from '../services/languagePackService';
import { getDeviceLocales } from '../services/deviceLocaleService';

const STATIC_RESOURCES = { en: { translation: en }, hr: { translation: hr } } as const;
const STATIC_LANGUAGES = Object.keys(STATIC_RESOURCES) as StaticLanguage[];

type StaticLanguage = keyof typeof STATIC_RESOURCES;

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
export const SUPPORTED_LANGUAGES = [...APP_LANGUAGE_OPTIONS];
export type SupportedLanguage = AppLanguage;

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
  const deviceLang = normalizeLanguageCode(getDeviceLocales()[0]?.languageCode ?? 'en');
  return (APP_LANGUAGE_OPTIONS as readonly string[]).includes(deviceLang)
    ? (deviceLang as AppLanguage)
    : 'en';
}

function toI18nLanguage(language: string): SupportedLanguage {
  const normalized = normalizeLanguageCode(language);
  return APP_LANGUAGE_OPTIONS.includes(normalized as AppLanguage)
    ? (normalized as SupportedLanguage)
    : 'en';
}

function isStaticLanguage(language: string): language is StaticLanguage {
  return STATIC_LANGUAGES.includes(language as StaticLanguage);
}

async function loadLanguageResources(
  language: SupportedLanguage
): Promise<Record<string, string> | null> {
  if (isStaticLanguage(language)) {
    return null;
  }
  return getOrCreateDynamicLanguagePack(language, en as Record<string, string>);
}

export async function applyLanguagePreference(language: string): Promise<void> {
  const normalized = toI18nLanguage(language);
  await setLanguage(normalized);
  const dynamicPack = await loadLanguageResources(normalized);
  if (i18n.isInitialized) {
    if (dynamicPack) {
      i18n.addResourceBundle(normalized, 'translation', dynamicPack, true, true);
    }
    await i18n.changeLanguage(dynamicPack || isStaticLanguage(normalized) ? normalized : 'en');
  }
}

export async function initI18n(): Promise<void> {
  const persisted = await getLanguage();
  const preferred = persisted ?? getDeviceLanguage();
  const normalizedPreferred = toI18nLanguage(preferred);
  const dynamicPack = await loadLanguageResources(normalizedPreferred);
  const resources = dynamicPack
    ? {
        ...STATIC_RESOURCES,
        [normalizedPreferred]: { translation: dynamicPack },
      }
    : STATIC_RESOURCES;
  const lng = dynamicPack || isStaticLanguage(normalizedPreferred) ? normalizedPreferred : 'en';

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
