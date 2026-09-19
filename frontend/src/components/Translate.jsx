import React, { useEffect, useState } from 'react';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function Translate({ children, className = '' }) {
  const { locale } = useI18n();
  const { token } = useAuth();
  const [translatedText, setTranslatedText] = useState('');
  const [loading, setLoading] = useState(false);

  const text = typeof children === 'string' ? children : '';

  useEffect(() => {
    if (!text) {
      setTranslatedText('');
      return;
    }

    if (locale === 'en') {
      setTranslatedText(text);
      return;
    }

    const cacheKey = `tr_${locale}_${text.substring(0, 80).replace(/[^a-zA-Z0-9]/g, '_')}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      setTranslatedText(cached);
      return;
    }

    // Translate online
    const fetchTranslation = async () => {
      setLoading(true);
      try {
        const res = await api.translateText(text, locale, 'en', token);
        if (res.success && res.translated) {
          localStorage.setItem(cacheKey, res.translated);
          setTranslatedText(res.translated);
        } else {
          setTranslatedText(text); // fallback
        }
      } catch (err) {
        console.error('Dynamic translation failed:', err);
        setTranslatedText(text);
      } finally {
        setLoading(false);
      }
    };

    fetchTranslation();
  }, [text, locale, token]);

  if (!text) return children;

  return (
    <span className={className}>
      {loading ? (
        <span className="opacity-60">{translatedText || text}</span>
      ) : (
        translatedText || text
      )}
    </span>
  );
}
