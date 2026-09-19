import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    const saved = localStorage.getItem('agri_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.theme || 'Dark';
      } catch (e) {
        return 'Dark';
      }
    }
    return 'Dark';
  });

  const applyTheme = (themeName) => {
    const body = document.body;
    body.classList.remove('light-theme', 'dark-theme');

    if (themeName === 'Light') {
      body.classList.add('light-theme');
    } else if (themeName === 'Dark') {
      body.classList.add('dark-theme');
    } else {
      // System Default
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (systemDark) {
        body.classList.add('dark-theme');
      } else {
        body.classList.add('light-theme');
      }
    }
  };

  useEffect(() => {
    applyTheme(theme);

    // Watch system changes if System Default is selected
    if (theme === 'System') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const listener = () => applyTheme('System');
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    }
  }, [theme]);

  const setTheme = (newTheme) => {
    setThemeState(newTheme);
    
    // Merge into agri_settings localStorage
    const saved = localStorage.getItem('agri_settings');
    let settings = {};
    if (saved) {
      try {
        settings = JSON.parse(saved);
      } catch (e) {}
    }
    settings.theme = newTheme;
    localStorage.setItem('agri_settings', JSON.stringify(settings));
    
    applyTheme(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
