import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import i18n, {
  SUPPORTED_LANGUAGES,
  applyDocumentLanguage,
  getInitialLocale,
  normalizeLanguageCode
} from '../i18n';

const I18nContext = createContext();

function humanizeFallbackKey(key = '') {
  const leaf = String(key).split('.').pop() || '';
  if (!leaf) return '';
  return leaf
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^\w/, c => c.toUpperCase());
}

export const I18nProvider = ({ children }) => {
  const { t: i18nT } = useTranslation();
  const [locale, setLocale] = useState(() => getInitialLocale().locale);
  const [isManualLanguage, setIsManualLanguage] = useState(() => getInitialLocale().isManual);

  const syncLocale = useCallback((lang, { manual = true } = {}) => {
    const normalized = normalizeLanguageCode(lang);
    if (!normalized) return;

    setLocale(normalized);
    if (manual) {
      setIsManualLanguage(true);
      try {
        localStorage.setItem('preferredLanguage', normalized);
        localStorage.setItem('agri_locale', normalized);
        localStorage.setItem('agri_locale_source', 'manual');
      } catch {}
    }

    applyDocumentLanguage(normalized);
    if (i18n.language !== normalized) {
      i18n.changeLanguage(normalized).catch(() => {});
    }
    window.dispatchEvent(new CustomEvent('agri-locale-change', { detail: normalized }));
  }, []);

  const changeLanguage = useCallback((lang) => {
    syncLocale(lang, { manual: true });
  }, [syncLocale]);

  useEffect(() => {
    applyDocumentLanguage(locale);
    if (i18n.language !== locale) {
      i18n.changeLanguage(locale).catch(() => {});
    }
  }, [locale]);

  useEffect(() => {
    const handleCustomChange = (e) => {
      const normalized = normalizeLanguageCode(e.detail);
      if (normalized && normalized !== locale) {
        setLocale(normalized);
        applyDocumentLanguage(normalized);
        if (i18n.language !== normalized) {
          i18n.changeLanguage(normalized).catch(() => {});
        }
      }
    };

    const handleStorageChange = (e) => {
      if ((e.key === 'preferredLanguage' || e.key === 'agri_locale') && e.newValue) {
        const normalized = normalizeLanguageCode(e.newValue);
        if (normalized && normalized !== locale) {
          setLocale(normalized);
          setIsManualLanguage(localStorage.getItem('agri_locale_source') !== 'auto');
          applyDocumentLanguage(normalized);
          if (i18n.language !== normalized) {
            i18n.changeLanguage(normalized).catch(() => {});
          }
        }
      }
    };

    window.addEventListener('agri-locale-change', handleCustomChange);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('agri-locale-change', handleCustomChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [locale]);

  // Backward-compatible translator supporting:
  //   t('key')
  //   t('key', { name: 'Ravi' })
  //   t('key', 'English fallback')
  //   t('key', 'English fallback {name}', { name: 'Ravi' })
  // Never exposes raw dotted keys like "sidebar.fooBar".
  const t = useCallback((key, defaultOrParams, maybeParams) => {
    if (!key) return '';

    const hasExplicitDefault = typeof defaultOrParams === 'string';
    const defaultValue = hasExplicitDefault ? defaultOrParams : undefined;
    const params = hasExplicitDefault
      ? (maybeParams && typeof maybeParams === 'object' ? maybeParams : {})
      : (defaultOrParams && typeof defaultOrParams === 'object' ? defaultOrParams : {});

    const translated = i18nT(key, {
      ...params,
      defaultValue: defaultValue !== undefined ? defaultValue : ''
    });

    if (translated && translated !== key) {
      return translated;
    }

    if (defaultValue) {
      return defaultValue;
    }

    return humanizeFallbackKey(key);
  }, [i18nT]);

  return (
    <I18nContext.Provider
      value={{
        locale,
        t,
        changeLanguage,
        languages: SUPPORTED_LANGUAGES,
        isManualLanguage
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
