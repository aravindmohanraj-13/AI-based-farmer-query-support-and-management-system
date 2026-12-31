import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import { api } from '../services/api';
import { Settings as SettingsIcon, Save, RefreshCcw, HelpCircle, Shield, Bell, Eye, Lock, Mail, Bug, Globe, User } from 'lucide-react';

export default function Settings() {
  const { user, token, updateUser } = useAuth();
  const { t, locale, changeLanguage } = useI18n();
  const { theme, setTheme } = useTheme();

  // Settings State
  const [settings, setSettings] = useState({
    theme: 'Dark',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12-hour',
    language: 'en',
    // Notifications
    priceAlerts: true,
    weatherAlerts: true,
    diseaseAlerts: true,
    remindersAlerts: true,
    forumNotifications: true,
    // Dashboard preferences
    showTips: true,
    showWeatherWidget: true,
    showMarketWidget: true,
    defaultLanding: '/app',
    // Data Preferences
    defaultCrop: 'Coconut',
    defaultDistrict: 'Kottayam',
    // Security
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    twoFactor: false
  });

  const [activeTab, setActiveTab] = useState('general');
  const [successAlert, setSuccessAlert] = useState('');
  const [errorAlert, setErrorAlert] = useState('');

  const crops = [
    'Coconut', 'Paddy', 'Rubber', 'Banana', 'Pepper', 'Cardamom', 'Coffee', 'Tea',
    'Ginger', 'Turmeric', 'Arecanut', 'Cashew', 'Cocoa', 'Tapioca', 'Jackfruit',
    'Mango', 'Pineapple', 'Nutmeg', 'Vanilla', 'Onion', 'Tomato', 'Brinjal',
    'Okra', 'Chilli', 'Cabbage', 'Cauliflower', 'Cucumber', 'Bitter Gourd',
    'Ash Gourd', 'Pumpkin', 'Green Gram', 'Black Gram', 'Cowpea', 'Groundnut',
    'Sesame', 'Sugarcane'
  ];

  const districts = [
    'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam',
    'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram',
    'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'
  ];

  useEffect(() => {
    const saved = localStorage.getItem('agri_settings');
    if (saved) {
      setSettings(prev => ({ ...prev, ...JSON.parse(saved) }));
    } else {
      setSettings(prev => ({ ...prev, language: locale || 'en' }));
    }
  }, [locale]);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [profileData, setProfileData] = useState({
    fullName: '',
    phone: '',
    email: '',
    district: '',
    crops: ''
  });

  useEffect(() => {
    if (activeTab === 'profile' && !profileLoaded && token) {
      const loadProfile = async () => {
        try {
          const res = await api.getProfile(token);
          if (res.success) {
            setProfileData({
              fullName: res.data.fullName || '',
              phone: res.data.phone || '',
              email: res.data.email || '',
              district: res.data.district || '',
              crops: res.data.crops || ''
            });
            setProfileLoaded(true);
          }
        } catch (e) {
          console.error('Error loading profile in settings page:', e);
        }
      };
      loadProfile();
    }
  }, [activeTab, token, profileLoaded]);
  const handleSave = async (e) => {
    e.preventDefault();
    setSuccessAlert('');
    setErrorAlert('');

    if (activeTab === 'profile') {
      try {
        const res = await api.updateProfile(profileData, token);
        if (res.success) {
          setSuccessAlert('Profile details updated successfully!');
          if (user) {
            updateUser({
              ...user,
              fullName: profileData.fullName,
              phone: profileData.phone,
              email: profileData.email,
              district: profileData.district
            });
          }
          setTimeout(() => setSuccessAlert(''), 4000);
        } else {
          setErrorAlert(res.message || 'Failed to save profile changes.');
        }
      } catch (err) {
        setErrorAlert('Server error: failed to update profile details.');
      }
      return;
    }

    // Password validation if they fill any password field
    if (settings.currentPassword || settings.newPassword || settings.confirmPassword) {
      if (!settings.currentPassword || !settings.newPassword || !settings.confirmPassword) {
        setErrorAlert('All password fields are required to update your password.');
        return;
      }
      if (settings.newPassword !== settings.confirmPassword) {
        setErrorAlert('New passwords do not match.');
        return;
      }
      if (settings.newPassword.length < 6) {
        setErrorAlert('Password must be at least 6 characters long.');
        return;
      }

      try {
        const res = await api.changePassword({
          currentPassword: settings.currentPassword,
          newPassword: settings.newPassword
        }, token);

        if (!res.success) {
          setErrorAlert(res.message || 'Failed to update password');
          return;
        }
      } catch (err) {
        setErrorAlert('Connection error: could not save password change on server.');
        return;
      }
    }

    localStorage.setItem('agri_settings', JSON.stringify(settings));
    
    // Sync app language immediately
    if (settings.language !== locale) {
      changeLanguage(settings.language);
    }

    setSuccessAlert('Settings saved successfully!');
    
    // Reset password fields
    setSettings(prev => ({
      ...prev,
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }));

    setTimeout(() => setSuccessAlert(''), 4000);
  };

  const handleReset = () => {
    const defaults = {
      theme: 'Dark',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '12-hour',
      language: 'en',
      priceAlerts: true,
      weatherAlerts: true,
      diseaseAlerts: true,
      remindersAlerts: true,
      forumNotifications: true,
      showTips: true,
      showWeatherWidget: true,
      showMarketWidget: true,
      defaultLanding: '/app',
      defaultCrop: 'Coconut',
      defaultDistrict: 'Kottayam',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
      twoFactor: false
    };
    setSettings(defaults);
    localStorage.setItem('agri_settings', JSON.stringify(defaults));
    setTheme('Dark');
    
    if (locale !== 'en') {
      changeLanguage('en');
    }
    setSuccessAlert('Settings reset to default values.');
    setTimeout(() => setSuccessAlert(''), 4000);
  };

  const getTranslatedCropName = (cropName) => {
    const key = cropName.toLowerCase();
    return t(`crops.${key}`) || cropName;
  };

  const getTranslatedDistrictName = (districtName) => {
    const key = districtName.toLowerCase();
    return t(`districts.${key}`) || districtName;
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full relative animate-fade-in">
      
      {/* Title */}
      <div className="flex flex-col gap-1.5 border-b border-slate-200 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-emerald-800 flex items-center gap-3">
          <SettingsIcon className="w-8 h-8 text-emerald-600" />
          <span>⚙ {t('profile.title')}</span>
        </h1>
        <p className="text-slate-500 text-sm">Configure system configurations, preferences, language translations, and alert schedules.</p>
      </div>

      {successAlert && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successAlert}</span>
        </div>
      )}

      {errorAlert && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span>{errorAlert}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Navigation Tabs */}
        <div className="md:col-span-3 flex flex-col gap-2 font-semibold text-xs">
          {[
            { id: 'profile', label: 'Profile & Account', icon: User },
            { id: 'general', label: 'General Settings', icon: Globe },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'preferences', label: 'Preferences', icon: Eye },
            { id: 'privacy', label: 'Privacy & Security', icon: Shield },
            { id: 'support', label: 'Help & Support', icon: HelpCircle }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition text-left cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 shadow-[0_0_10px_rgba(16,185,129,0.05)]'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Right Side: Tab Form fields */}
        <div className="md:col-span-9 glass-panel rounded-3xl p-6">
          <form onSubmit={handleSave} className="flex flex-col gap-6 text-xs font-semibold">
            
            {activeTab === 'profile' && (
              <div className="flex flex-col gap-4 animate-fade-in text-slate-700">
                <span className="text-xs uppercase font-mono tracking-widest text-emerald-800 font-bold border-b border-slate-200 pb-2.5">
                  Profile & Account Details
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Full Name</label>
                    <input
                      type="text"
                      value={profileData.fullName}
                      onChange={(e) => setProfileData({ ...profileData, fullName: e.target.value })}
                      placeholder="Your Full Name"
                      className="input-field"
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Phone Number</label>
                    <input
                      type="text"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      placeholder="Phone number"
                      className="input-field"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Email Address</label>
                    <input
                      type="email"
                      value={profileData.email}
                      onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                      placeholder="Email Address"
                      className="input-field"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">District</label>
                    <select
                      value={profileData.district}
                      onChange={(e) => setProfileData({ ...profileData, district: e.target.value })}
                      className="input-field"
                    >
                      <option value="">Select District</option>
                      {districts.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Cultivated Crops</label>
                  <input
                    type="text"
                    value={profileData.crops}
                    onChange={(e) => setProfileData({ ...profileData, crops: e.target.value })}
                    placeholder="e.g. Banana, Coconut, Paddy"
                    className="input-field"
                  />
                  <span className="text-[10px] text-slate-400 font-mono mt-0.5">Separate multiple crops with commas.</span>
                </div>
              </div>
            )}

            {activeTab === 'general' && (
              <div className="flex flex-col gap-4 animate-fade-in text-slate-700">
                <span className="text-xs uppercase font-mono tracking-widest text-emerald-800 font-bold border-b border-slate-200 pb-2.5">
                  General Configurations
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Theme Choice</label>
                    <select
                      value={settings.theme}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSettings({ ...settings, theme: val });
                        setTheme(val);
                      }}
                      className="input-field"
                    >
                      <option value="Dark">Dark Mode</option>
                      <option value="Light">Light Mode (Default)</option>
                      <option value="System">Use System Preference</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.preferredLanguage') || 'Preferred Language'}</label>
                    <select
                      value={settings.language || locale}
                      onChange={(e) => {
                        const newLang = e.target.value;
                        setSettings({ ...settings, language: newLang });
                        changeLanguage(newLang);
                      }}
                      className="input-field"
                    >
                      <option value="en">English</option>
                      <option value="ta">தமிழ் (Tamil)</option>
                      <option value="te">తెలుగు (Telugu)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                      <option value="kn">ಕನ್ನಡ (Kannada)</option>
                      <option value="ml">മലയാളം (Malayalam)</option>
                      <option value="tanglish">Tanglish (தமிழ்)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Date Format</label>
                    <select
                      value={settings.dateFormat}
                      onChange={(e) => setSettings({ ...settings, dateFormat: e.target.value })}
                      className="input-field"
                    >
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Time Format</label>
                    <select
                      value={settings.timeFormat}
                      onChange={(e) => setSettings({ ...settings, timeFormat: e.target.value })}
                      className="input-field"
                    >
                      <option value="12-hour">12-Hour format (AM/PM)</option>
                      <option value="24-hour">24-Hour format</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="flex flex-col gap-4 animate-fade-in text-slate-700">
                <span className="text-xs uppercase font-mono tracking-widest text-emerald-800 font-bold border-b border-slate-200 pb-2.5">
                  Notification Schedule Toggles
                </span>

                <div className="flex flex-col gap-3">
                  {[
                    { key: 'priceAlerts', label: 'Market Price Alerts', desc: 'Notify when default crop rates change by more than 5%' },
                    { key: 'weatherAlerts', label: 'Weather Alerts', desc: 'Show warnings for localized rain risk multipliers or fungal conditions' },
                    { key: 'diseaseAlerts', label: 'Disease Alerts', desc: 'Alert when a crop infection is reported nearby' },
                    { key: 'remindersAlerts', label: 'Crop Reminders', desc: 'Push browser notifications when sowing/fertilizer schedules are due' },
                    { key: 'forumNotifications', label: 'Community Notifications', desc: 'Notify when someone replies to your threads' }
                  ].map(toggleItem => (
                    <label key={toggleItem.key} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50/50 border border-slate-200 hover:border-emerald-600/10 transition cursor-pointer select-none">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-bold text-slate-800">{toggleItem.label}</span>
                        <span className="text-[10px] text-slate-500 leading-normal">{toggleItem.desc}</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings[toggleItem.key]}
                        onChange={(e) => setSettings({ ...settings, [toggleItem.key]: e.target.checked })}
                        className="w-4 h-4 rounded border-gray-300 text-emerald-600 bg-white focus:ring-emerald-500 cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'preferences' && (
              <div className="flex flex-col gap-4 animate-fade-in text-slate-700">
                <span className="text-xs uppercase font-mono tracking-widest text-emerald-800 font-bold border-b border-slate-200 pb-2.5">
                  Dashboard & Widgets Preferences
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Default Crop */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('prices.selectCrop')}</label>
                    <select
                      value={settings.defaultCrop}
                      onChange={(e) => setSettings({ ...settings, defaultCrop: e.target.value })}
                      className="input-field"
                    >
                      {crops.map(c => <option key={c} value={c}>{getTranslatedCropName(c)}</option>)}
                    </select>
                  </div>

                  {/* Default District */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('prices.selectDistrict')}</label>
                    <select
                      value={settings.defaultDistrict}
                      onChange={(e) => setSettings({ ...settings, defaultDistrict: e.target.value })}
                      className="input-field"
                    >
                      {districts.map(d => <option key={d} value={d}>{getTranslatedDistrictName(d)}</option>)}
                    </select>
                  </div>

                  {/* Default Landing Route */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Default Landing Route</label>
                    <select
                      value={settings.defaultLanding}
                      onChange={(e) => setSettings({ ...settings, defaultLanding: e.target.value })}
                      className="input-field"
                    >
                      <option value="/app">Dashboard / Advisory Portal</option>
                      <option value="/history">Advisory History</option>
                      <option value="/reminders">Management Reminders</option>
                      <option value="/forum">Community Forum</option>
                      <option value="/prices">Market Price Tracker</option>
                    </select>
                  </div>

                  {/* Widgets layout config checkboxes */}
                  <div className="sm:col-span-2 flex flex-col gap-3 mt-2">
                    {[
                      { key: 'showTips', label: 'Show Quick Farming Tips Widget' },
                      { key: 'showWeatherWidget', label: 'Show Weather Widget on dashboard' },
                      { key: 'showMarketWidget', label: 'Show Market Trends Widget on dashboard' }
                    ].map(pref => (
                      <label key={pref.key} className="flex items-center justify-between p-3 rounded-xl bg-slate-50/50 border border-slate-200 cursor-pointer">
                        <span className="font-bold text-slate-800">{pref.label}</span>
                        <input
                          type="checkbox"
                          checked={settings[pref.key]}
                          onChange={(e) => setSettings({ ...settings, [pref.key]: e.target.checked })}
                          className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      </label>
                    ))}
                  </div>

                </div>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="flex flex-col gap-4 animate-fade-in text-slate-700">
                <span className="text-xs uppercase font-mono tracking-widest text-emerald-800 font-bold border-b border-slate-200 pb-2.5">
                  Privacy & Password Management
                </span>

                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Current Password</label>
                    <input
                      type="password"
                      value={settings.currentPassword}
                      onChange={(e) => setSettings({ ...settings, currentPassword: e.target.value })}
                      placeholder="••••••••"
                      className="input-field"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">New Password</label>
                      <input
                        type="password"
                        value={settings.newPassword}
                        onChange={(e) => setSettings({ ...settings, newPassword: e.target.value })}
                        placeholder="Min 6 characters"
                        className="input-field"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Confirm New Password</label>
                      <input
                        type="password"
                        value={settings.confirmPassword}
                        onChange={(e) => setSettings({ ...settings, confirmPassword: e.target.value })}
                        placeholder="Re-type password"
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50/50 border border-slate-200 hover:border-emerald-600/10 transition cursor-pointer select-none mt-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold text-slate-800">Two-Factor Authentication (2FA)</span>
                      <span className="text-[10px] text-slate-500 leading-normal">Require SMS verification code on login sessions</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.twoFactor}
                      onChange={(e) => setSettings({ ...settings, twoFactor: e.target.checked })}
                      className="w-4 h-4 rounded border-gray-300 text-emerald-600 bg-white focus:ring-emerald-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'support' && (
              <div className="flex flex-col gap-4 animate-fade-in text-slate-700">
                <span className="text-xs uppercase font-mono tracking-widest text-emerald-800 font-bold border-b border-slate-200 pb-2.5">
                  FAQ & Contacts Help Desk
                </span>

                <div className="flex flex-col gap-3 font-normal">
                  <div className="p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-100/50 text-slate-700">
                    <strong className="text-emerald-800 block text-xs mb-1">Q: How does offline mode sync?</strong>
                    <p className="text-[11px] text-slate-600 leading-normal">
                      AgriSaarthi saves queries locally if your connection drops. Once online, the Service Worker queues sync automatically.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-100/50 text-slate-700">
                    <strong className="text-emerald-800 block text-xs mb-1">Q: How do experts resolve escalations?</strong>
                    <p className="text-[11px] text-slate-600 leading-normal">
                      Complex agricultural questions are escalated to certified regional specialists, who receive diagnostic briefs to submit advisories.
                    </p>
                  </div>

                  <div className="mt-2">
                    <div className="p-3.5 rounded-xl bg-blue-50/40 border border-blue-100/50 flex items-center gap-3 w-full sm:w-1/2">
                      <Mail className="w-5 h-5 text-blue-600 shrink-0" />
                      <div className="text-[11px]">
                        <strong className="block text-slate-800">Email Help desk</strong>
                        <a href="https://mail.google.com/mail/?view=cm&fs=1&to=agrisaarthi6@gmail.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">agrisaarthi6@gmail.com</a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Actions buttons */}
            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 mt-2">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl btn-primary text-slate-100 font-semibold cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.08)]"
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
              
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl border border-gray-300 text-slate-700 font-semibold cursor-pointer hover:bg-gray-50 transition bg-white"
              >
                <RefreshCcw className="w-4 h-4" />
                <span>Reset to Default</span>
              </button>
            </div>

          </form>
        </div>

      </div>

    </div>
  );
}

// Simple alerts helpers locally for Settings context
function CheckCircle2({ className, ...props }) {
  return <div className={`flex items-center gap-2 ${className}`} {...props} />;
}
function AlertCircle({ className, ...props }) {
  return <div className={`flex items-center gap-2 ${className}`} {...props} />;
}
