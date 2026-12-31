import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { translations as baseTranslations } from '../utils/translations';
import enUi from '../locales/ui/en.json';
import taUi from '../locales/ui/ta.json';
import teUi from '../locales/ui/te.json';
import hiUi from '../locales/ui/hi.json';
import knUi from '../locales/ui/kn.json';
import mlUi from '../locales/ui/ml.json';
import tanglishUi from '../locales/ui/tanglish.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', htmlLang: 'en' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', htmlLang: 'ta' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', htmlLang: 'te' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', htmlLang: 'hi' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', htmlLang: 'kn' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', htmlLang: 'ml' },
  { code: 'tanglish', name: 'Tanglish', nativeName: 'Tanglish (தமிழ்)', htmlLang: 'en-IN' }
];

const SUPPORTED_CODES = new Set(SUPPORTED_LANGUAGES.map(l => l.code));

export function normalizeLanguageCode(code) {
  if (!code || typeof code !== 'string') return null;
  const clean = code.trim().toLowerCase();
  if (clean === 'tanglish') return 'tanglish';
  const short = clean.split(/[-_]/)[0];
  return SUPPORTED_CODES.has(short) ? short : null;
}

export function detectBrowserLanguage() {
  if (typeof navigator === 'undefined') return 'en';
  const candidates = [];
  if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages);
  if (navigator.language) candidates.push(navigator.language);

  for (const cand of candidates) {
    const matched = normalizeLanguageCode(cand);
    if (matched) return matched;
  }
  return 'en';
}

export function getInitialLocale() {
  if (typeof window === 'undefined') {
    return { locale: 'en', isManual: false };
  }
  try {
    const saved =
      normalizeLanguageCode(localStorage.getItem('preferredLanguage')) ||
      normalizeLanguageCode(localStorage.getItem('agri_locale'));
    const source = localStorage.getItem('agri_locale_source');

    if (saved) {
      return { locale: saved, isManual: source !== 'auto' };
    }

    const detected = detectBrowserLanguage();
    // Remember auto-detected locale only until the user makes a manual choice
    localStorage.setItem('agri_locale_source', 'auto');
    return { locale: detected, isManual: false };
  } catch {
    return { locale: 'en', isManual: false };
  }
}

export function applyDocumentLanguage(lang) {
  if (typeof document === 'undefined') return;
  const meta = SUPPORTED_LANGUAGES.find(l => l.code === lang) || SUPPORTED_LANGUAGES[0];
  document.documentElement.lang = meta.htmlLang;
  document.documentElement.dataset.uiLocale = meta.code;
}

function deepMerge(base = {}, override = {}) {
  const result = { ...base };
  for (const [key, value] of Object.entries(override || {})) {
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      result[key] &&
      typeof result[key] === 'object' &&
      !Array.isArray(result[key])
    ) {
      result[key] = deepMerge(result[key], value);
    } else if (value !== undefined && value !== null && value !== '') {
      result[key] = value;
    }
  }
  return result;
}

const enMerged = deepMerge(baseTranslations.en || {}, enUi);
const resources = {
  en: { translation: enMerged },
  ta: { translation: deepMerge(baseTranslations.ta || {}, taUi) },
  te: { translation: deepMerge(baseTranslations.te || {}, teUi) },
  hi: { translation: deepMerge(baseTranslations.hi || {}, hiUi) },
  kn: { translation: deepMerge(baseTranslations.kn || {}, knUi) },
  ml: { translation: deepMerge(baseTranslations.ml || {}, mlUi) },
  tanglish: { translation: deepMerge(enMerged, tanglishUi) }
};

const { locale: initialLocale } = getInitialLocale();

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources,
    lng: initialLocale,
    fallbackLng: 'en',
    returnNull: false,
    returnEmptyString: false,
    interpolation: {
      prefix: '{',
      suffix: '}',
      escapeValue: false
    },
    react: {
      useSuspense: false
    }
  });
}

applyDocumentLanguage(initialLocale);

export default i18n;
