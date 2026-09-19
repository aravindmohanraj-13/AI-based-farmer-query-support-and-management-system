import React, { createContext, useContext, useState } from 'react';
import { translations } from '../utils/translations';

const I18nContext = createContext();

export const I18nProvider = ({ children }) => {
  // Read saved locale from localStorage, default to 'en'
  const [locale, setLocale] = useState(() => {
    return localStorage.getItem('agri_locale') || 'en';
  });

  const changeLanguage = (lang) => {
    setLocale(lang);
    localStorage.setItem('agri_locale', lang);
  };

  // Dot-nested key resolver: t("reminders.title") -> translation lookup
  const t = (key) => {
    if (!key) return '';
    const keys = key.split('.');
    
    // 1. Attempt lookup in target locale
    let value = translations[locale] || translations['en'];
    for (let k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        value = null;
        break;
      }
    }

    if (value !== null && value !== undefined && typeof value === 'string') {
      return value;
    }

    // 2. Fallback lookup in English locale
    let fallback = translations['en'];
    for (let k of keys) {
      if (fallback && typeof fallback === 'object' && k in fallback) {
        fallback = fallback[k];
      } else {
        fallback = null;
        break;
      }
    }

    if (fallback !== null && fallback !== undefined && typeof fallback === 'string') {
      return fallback;
    }

    // 3. Absolute fallback: return raw key
    return key;
  };

  return (
    <I18nContext.Provider value={{ locale, t, changeLanguage }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
