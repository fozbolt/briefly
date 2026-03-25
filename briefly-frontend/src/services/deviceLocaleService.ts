type DeviceLocale = {
  languageCode?: string | null;
  regionCode?: string | null;
};

function readExpoLocales(): DeviceLocale[] {
  try {
    // Dynamic require keeps node-based test runs away from react-native parsing.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const module = require('expo-localization');
    if (typeof module?.getLocales === 'function') {
      const locales = module.getLocales();
      if (Array.isArray(locales)) {
        return locales;
      }
    }
  } catch {
    // Fall through to JS runtime locale fallback.
  }
  return [];
}

function readIntlLocale(): DeviceLocale[] {
  try {
    const runtimeLocale = Intl.DateTimeFormat().resolvedOptions().locale;
    if (!runtimeLocale) {
      return [];
    }
    const normalized = runtimeLocale.replace('_', '-');
    const [languageCode, regionCode] = normalized.split('-');
    return [
      {
        languageCode: languageCode?.trim().toLowerCase() || 'en',
        regionCode: regionCode?.trim().toUpperCase() || undefined,
      },
    ];
  } catch {
    return [];
  }
}

export function getDeviceLocales(): DeviceLocale[] {
  const locales = readExpoLocales();
  if (locales.length > 0) {
    return locales;
  }
  return readIntlLocale();
}
