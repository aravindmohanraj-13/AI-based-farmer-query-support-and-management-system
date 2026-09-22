import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../utils/translations';

const I18nContext = createContext();

export const I18nProvider = ({ children }) => {
  // Read saved locale from localStorage, default to 'en'
  const [locale, setLocale] = useState(() => {
    return localStorage.getItem('preferredLanguage') || localStorage.getItem('agri_locale') || 'en';
  });

  const changeLanguage = (lang) => {
    if (!lang) return;
    setLocale(lang);
    localStorage.setItem('preferredLanguage', lang);
    localStorage.setItem('agri_locale', lang);
    window.dispatchEvent(new CustomEvent('agri-locale-change', { detail: lang }));
  };

  useEffect(() => {
    const handleCustomChange = (e) => {
      if (e.detail && e.detail !== locale) {
        setLocale(e.detail);
      }
    };
    const handleStorageChange = (e) => {
      if ((e.key === 'preferredLanguage' || e.key === 'agri_locale') && e.newValue && e.newValue !== locale) {
        setLocale(e.newValue);
      }
    };

    window.addEventListener('agri-locale-change', handleCustomChange);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('agri-locale-change', handleCustomChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [locale]);

  // Dot-nested key resolver with fallback to English and parameter interpolation
  // Example: t("dashboard.helloUser", { name: "Vasanth" })
  const t = (key, params = {}) => {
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

    // 2. Fallback lookup in English locale
    if (value === null || value === undefined || (typeof value !== 'string' && typeof value !== 'number')) {
      let fallback = translations['en'];
      for (let k of keys) {
        if (fallback && typeof fallback === 'object' && k in fallback) {
          fallback = fallback[k];
        } else {
          fallback = null;
          break;
        }
      }
      value = fallback;
    }

    // 3. Absolute fallback: return raw key
    if (value === null || value === undefined) {
      return key;
    }

    // Parameter interpolation
    if (typeof value === 'string' && params && typeof params === 'object') {
      let interpolated = value;
      for (const [pKey, pVal] of Object.entries(params)) {
        interpolated = interpolated.replace(new RegExp(`\\{${pKey}\\}`, 'g'), pVal !== undefined && pVal !== null ? pVal : '');
      }
      return interpolated;
    }

    return value;
  };

  return (
    <I18nContext.Provider value={{ locale, t, changeLanguage }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
