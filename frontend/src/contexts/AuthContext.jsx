import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { API_BASE_URL } from '../config/apiConfig';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem('agri_active_user');
      return cached ? JSON.parse(cached) : null;
    } catch (e) {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem('agri_jwt_token') || '');
  const didCheck = useRef(false);

  // Load active session from server or cache on initialization
  useEffect(() => {
    if (didCheck.current) return;
    didCheck.current = true;

    const checkAuth = async () => {
      const storedToken = localStorage.getItem('agri_jwt_token');
      const publicPaths = ['/login', '/register', '/', '/forgot-password'];
      const isPublicPath = publicPaths.includes(window.location.pathname);

      if (storedToken && !isPublicPath) {
        try {
          const res = await fetch(`${API_BASE_URL}/auth/me`, {
            headers: {
              'Authorization': `Bearer ${storedToken}`
            }
          });
          const data = await res.json();
          if (data.success) {
            setUser(data.user);
            setToken(storedToken);
          } else {
            // Token expired or invalid
            localStorage.removeItem('agri_jwt_token');
            localStorage.removeItem('agri_active_user');
            setUser(null);
            setToken('');
          }
        } catch (error) {
          console.error('Session restoration failed:', error);
          // Network error or server down, fallback to localStorage
          const activeSession = localStorage.getItem('agri_active_user');
          if (activeSession) {
            setUser(JSON.parse(activeSession));
            setToken(storedToken);
          }
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  // Inactivity Auto-Logout Timer (15 Minutes)
  useEffect(() => {
    if (!user) return;

    let timeoutId;
    const INACTIVITY_LIMIT = 15 * 60 * 1000; // 15 minutes

    const logoutDueToInactivity = () => {
      alert('Your session has expired due to inactivity. Please log in again.');
      logout();
    };

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(logoutDueToInactivity, INACTIVITY_LIMIT);
    };

    const events = ['mousemove', 'mousedown', 'keypress', 'click', 'scroll', 'touchstart'];
    events.forEach(e => window.addEventListener(e, resetTimer));

    resetTimer(); // Initialize timer

    return () => {
      clearTimeout(timeoutId);
      events.forEach(e => window.removeEventListener(e, resetTimer));
    };
  }, [user]);

  const login = async (username, password) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem('agri_jwt_token', data.token);
        localStorage.setItem('agri_active_user', JSON.stringify(data.user));
        setUser(data.user);
        setToken(data.token);
        return { success: true, user: data.user };
      } else {
        return { success: false, message: data.message || 'Invalid Username or Password' };
      }
    } catch (error) {
      console.error('Login request error:', error);
      return { success: false, message: 'Server connection failed. Please try again.' };
    }
  };

  const register = async (userData) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem('agri_jwt_token', data.token);
        localStorage.setItem('agri_active_user', JSON.stringify(data.user));
        setUser(data.user);
        setToken(data.token);
        return { success: true, user: data.user };
      } else {
        return { success: false, message: data.message || 'Registration failed' };
      }
    } catch (error) {
      console.error('Register request error:', error);
      return { success: false, message: 'Server connection failed. Please try again.' };
    }
  };

  // Periodic Heartbeat to maintain real-time online presence
  useEffect(() => {
    if (!user || !token) return;
    // Initial heartbeat
    fetch(`${API_BASE_URL}/auth/heartbeat`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    }).catch(() => {});

    const interval = setInterval(() => {
      fetch(`${API_BASE_URL}/auth/heartbeat`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      }).catch(() => {});
    }, 2 * 60 * 1000);

    return () => clearInterval(interval);
  }, [user, token]);

  // Keys that hold session-specific or user-cached data.
  // Language preferences (preferredLanguage, agri_locale, agri_locale_source) and DB records are preserved.
  const clearSessionData = () => {
    const keysToRemove = [
      'agri_jwt_token',
      'agri_token',
      'agri_active_user',
      'agri_chat_selected_user',
      'agri_reminders',
      'agri_queries'
    ];
    try {
      keysToRemove.forEach((key) => localStorage.removeItem(key));
      sessionStorage.clear();
    } catch (e) {
      console.warn('Session storage cleanup warning:', e);
    }
  };

  const logout = async () => {
    const currentToken = token || localStorage.getItem('agri_jwt_token') || localStorage.getItem('agri_token');
    let serverRevoked = false;
    let error = null;

    if (currentToken) {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          serverRevoked = data.success !== false;
        } else if (res.status === 401) {
          // Token already invalid/expired on server
          serverRevoked = true;
        } else {
          error = 'Could not confirm server logout, but your local session has been cleared.';
        }
      } catch (err) {
        error = 'Server could not be reached during logout. Your local session has been cleared.';
      }
    } else {
      serverRevoked = true;
    }

    clearSessionData();
    setUser(null);
    setToken('');
    window.dispatchEvent(new CustomEvent('agri-auth-logout'));

    return { success: true, serverRevoked, error };
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('agri_active_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider value={{ user, loading, token, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
