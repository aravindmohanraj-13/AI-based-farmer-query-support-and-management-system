import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { 
  User, Mail, Shield, Calendar, Upload, CheckCircle2, 
  AlertCircle, Save, Phone, MapPin, Key, Lock, CheckCircle
} from 'lucide-react';

export default function Profile() {
  const { token, user, updateUser } = useAuth();
  const { t, locale, changeLanguage } = useI18n();

  const [profileData, setProfileData] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Password change sub-form
  const [showPasswordBox, setShowPasswordBox] = useState(false);
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.getProfile(token);
      if (res.success) {
        setProfileData(res.data);
      } else {
        setErrorMsg(res.message || 'Failed to load profile data.');
      }
    } catch (err) {
      setErrorMsg('Error loading profile from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProfile();
    }
  }, [token]);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validation checks
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setErrorMsg('Only JPEG, PNG, or WEBP images are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('File size exceeds 5MB limit.');
      return;
    }

    const formData = new FormData();
    formData.append('image', file);

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.uploadProfileImage(formData, token);
      if (res.success) {
        setProfileData(prev => ({ ...prev, profileImage: res.url }));
        setSuccessMsg('Profile image updated successfully.');
        // Update context user session to refresh image in header
        if (user) {
          updateUser({ ...user, profileImage: res.url });
        }
      } else {
        setErrorMsg(res.message);
      }
    } catch (err) {
      setErrorMsg('Image upload failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await api.updateProfile(profileData, token);
      if (res.success) {
        setSuccessMsg('Profile updated successfully.');
        setEditMode(false);
        // Sync context user
        if (user) {
          updateUser({
            ...user,
            fullName: profileData.fullName,
            phone: profileData.phone,
            email: profileData.email,
            language: profileData.language,
            district: profileData.district
          });
        }
        // Change language context if updated
        if (profileData.language !== locale) {
          changeLanguage(profileData.language);
        }
        await fetchProfile();
      } else {
        setErrorMsg(res.message);
      }
    } catch (err) {
      setErrorMsg('Failed to save profile changes.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      setErrorMsg('New passwords do not match');
      return;
    }
    if (passwords.newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.changePassword(passwords, token);
      if (res.success) {
        setSuccessMsg('Password updated successfully.');
        setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setShowPasswordBox(false);
      } else {
        setErrorMsg(res.message);
      }
    } catch (err) {
      setErrorMsg('Password update failed.');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !profileData) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-12 h-12 rounded-full border-4 border-emerald-950 border-t-emerald-400 animate-spin"></div>
        <span className="text-slate-400 font-mono tracking-widest text-xs uppercase">Loading Profile...</span>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="text-center py-10 text-red-400 font-bold">
        {errorMsg || 'Failed to fetch user profile information.'}
      </div>
    );
  }

  const districts = ['Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur'];

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full relative animate-fade-in pb-10">
      
      {/* Title */}
      <div className="flex flex-col gap-1 border-b border-emerald-950/10 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-gradient-green flex items-center gap-3">
          <User className="w-8 h-8 text-emerald-400" />
          <span>{t('profile.title') || 'Profile Settings'}</span>
        </h1>
        <p className="text-slate-400 text-sm">{t('profile.desc') || 'Review database parameters, update contacts, or modify preference constraints.'}</p>
      </div>

      {/* Success/Error Alerts */}
      {successMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-950/40 border border-red-500/20 text-red-400 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Role Profile Card */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="glass-panel rounded-3xl p-6 flex flex-col items-center gap-4 text-center">
            
            {/* Avatar image representation */}
            <div className="relative group">
              <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center border-2 border-emerald-400/30 overflow-hidden shadow-xl relative">
                {profileData.profileImage ? (
                  <img src={profileData.profileImage} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-14 h-14 text-slate-100" />
                )}
              </div>
              
              <label className="absolute bottom-0 right-0 p-2 rounded-full bg-slate-900 border border-slate-800 text-emerald-400 cursor-pointer hover:border-emerald-500 transition shadow-lg">
                <Upload className="w-4 h-4" />
                <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>

            {/* Profile Card Header */}
            <div className="flex flex-col mt-2">
              <span className="text-base font-bold text-slate-100">{profileData.fullName}</span>
              
              {/* Conditional ID Displays */}
              {profileData.role === 'admin' && (
                <span className="text-xs text-amber-400 font-mono font-bold mt-0.5">{profileData.adminId}</span>
              )}
              {profileData.role === 'expert' && (
                <div className="flex flex-col gap-0.5 mt-0.5">
                  <span className="text-xs text-cyan-400 font-mono font-bold">{profileData.expertId}</span>
                  <span className="text-[10px] text-slate-400">{profileData.specialization}</span>
                </div>
              )}
              {profileData.role === 'farmer' && (
                <div className="flex flex-col gap-0.5 mt-0.5">
                  <span className="text-xs text-emerald-400 font-mono font-bold">{profileData.farmerId}</span>
                  <span className="text-[10px] text-slate-400">District: {profileData.district}</span>
                </div>
              )}
            </div>

            {/* Profile Card Details List */}
            <div className="w-full flex flex-col gap-2.5 text-xs text-slate-400 border-t border-emerald-950/20 pt-4 text-left font-semibold">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="truncate">{profileData.email || 'No email registered'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="capitalize">Role: {profileData.role === 'admin' ? 'Administrator' : profileData.role}</span>
              </div>
              {profileData.role === 'expert' && (
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Availability: {profileData.availability ? 'Online / Available' : 'Offline'}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Date Joined: {new Date(profileData.createdAt).toLocaleDateString()}</span>
              </div>
            </div>

          </div>
        </div>

        {/* Right Column: Editable Profile Fields Form */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <form onSubmit={handleProfileSubmit} className="glass-panel rounded-3xl p-6 flex flex-col gap-5">
            <div className="flex justify-between items-center border-b border-emerald-950/15 pb-3">
              <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold">
                {editMode ? (t('profile.editTitle') || 'Edit Profile Settings') : (t('profile.infoTitle') || 'Personal Profile Parameters')}
              </span>
              {!editMode && (
                <button
                  type="button"
                  onClick={() => setEditMode(true)}
                  className="px-4 py-1.5 rounded-xl btn-primary text-slate-100 text-xs font-semibold cursor-pointer"
                >
                  {t('profile.editBtn') || 'Edit Profile'}
                </button>
              )}
            </div>

            {/* Dynamic Inputs grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
              
              {/* Full Name */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.fullName') || 'Full Name'}</label>
                <input
                  type="text"
                  required
                  disabled={!editMode || profileData.role === 'expert'}
                  value={profileData.fullName}
                  onChange={(e) => setProfileData({ ...profileData, fullName: e.target.value })}
                  className="p-2.5 rounded-lg input-field text-slate-200 disabled:opacity-60"
                />
              </div>

              {/* Username (Always Read Only) */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Username (Read Only)</label>
                <input
                  type="text"
                  disabled
                  value={profileData.username}
                  className="p-2.5 rounded-lg input-field text-slate-400 bg-slate-950/40 border-slate-900 cursor-not-allowed"
                />
              </div>

              {/* Phone Number */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.phone') || 'Phone Number'}</label>
                <input
                  type="tel"
                  required
                  disabled={!editMode}
                  value={profileData.phone}
                  onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                  className="p-2.5 rounded-lg input-field text-slate-200 disabled:opacity-60"
                />
              </div>

              {/* Email */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.email') || 'Email Address'}</label>
                <input
                  type="email"
                  required
                  disabled={!editMode}
                  value={profileData.email}
                  onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                  className="p-2.5 rounded-lg input-field text-slate-200 disabled:opacity-60"
                />
              </div>

              {/* Preferred Language */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.preferredLanguage') || 'Preferred Language'}</label>
                <select
                  disabled={!editMode}
                  value={profileData.language}
                  onChange={(e) => setProfileData({ ...profileData, language: e.target.value })}
                  className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200 disabled:opacity-60"
                >
                  <option value="en">English</option>
                  <option value="ta">தமிழ் (Tamil - TA)</option>
                  <option value="ml">മലയാളം (Malayalam - ML)</option>
                  <option value="kn">ಕನ್ನಡ (Kannada - KN)</option>
                  <option value="te">తెలుగు (Telugu - TE)</option>
                  <option value="hi">हिन्दी (Hindi - HI)</option>
                </select>
              </div>

              {/* -------------------------------------------------- */}
              {/* ADMIN ROLE EXCLUSIVE DISPLAYS */}
              {/* -------------------------------------------------- */}
              {profileData.role === 'admin' && (
                <>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Department (Read Only)</label>
                    <input
                      type="text" disabled value={profileData.department}
                      className="p-2.5 rounded-lg input-field text-slate-400 bg-slate-950/40 border-slate-900 cursor-not-allowed"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">State Jurisdiction (Read Only)</label>
                    <input
                      type="text" disabled value={profileData.state}
                      className="p-2.5 rounded-lg input-field text-slate-400 bg-slate-950/40 border-slate-900 cursor-not-allowed"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Last Simulated Login</label>
                    <input
                      type="text" disabled value={new Date(profileData.lastLogin).toLocaleString()}
                      className="p-2.5 rounded-lg input-field text-slate-400 bg-slate-950/40 border-slate-900 cursor-not-allowed font-mono"
                    />
                  </div>
                </>
              )}

              {/* -------------------------------------------------- */}
              {/* EXPERT ROLE EXCLUSIVE DISPLAYS */}
              {/* -------------------------------------------------- */}
              {profileData.role === 'expert' && (
                <>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Specialization (Read Only)</label>
                    <input
                      type="text" disabled value={profileData.specialization}
                      className="p-2.5 rounded-lg input-field text-slate-400 bg-slate-950/40 border-slate-900 cursor-not-allowed"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Assigned District (Read Only)</label>
                    <input
                      type="text" disabled value={profileData.district}
                      className="p-2.5 rounded-lg input-field text-slate-400 bg-slate-950/40 border-slate-900 cursor-not-allowed"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Experience (Read Only)</label>
                    <input
                      type="text" disabled value={profileData.experience}
                      className="p-2.5 rounded-lg input-field text-slate-400 bg-slate-950/40 border-slate-900 cursor-not-allowed"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Availability Status</label>
                    <select
                      disabled={!editMode}
                      value={profileData.availability ? 'true' : 'false'}
                      onChange={(e) => setProfileData({ ...profileData, availability: e.target.value === 'true' })}
                      className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200 disabled:opacity-60"
                    >
                      <option value="true">Available / Online</option>
                      <option value="false">Unavailable / Offline</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Assigned Tickets Count</label>
                    <input
                      type="text" disabled value={profileData.assignedQueries}
                      className="p-2.5 rounded-lg input-field text-slate-400 bg-slate-950/40 border-slate-900 cursor-not-allowed font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Resolved Tickets Count</label>
                    <input
                      type="text" disabled value={profileData.resolvedQueries}
                      className="p-2.5 rounded-lg input-field text-slate-400 bg-slate-950/40 border-slate-900 cursor-not-allowed font-mono"
                    />
                  </div>
                </>
              )}

              {/* -------------------------------------------------- */}
              {/* FARMER ROLE EXCLUSIVE DISPLAYS */}
              {/* -------------------------------------------------- */}
              {profileData.role === 'farmer' && (
                <>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.district') || 'Cultivation District'}</label>
                    <select
                      disabled={!editMode}
                      value={profileData.district}
                      onChange={(e) => setProfileData({ ...profileData, district: e.target.value })}
                      className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200 disabled:opacity-60 font-sans"
                    >
                      {['Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur', 'Kozhikode', 'Malappuram'].map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.state') || 'State Region'}</label>
                    <input
                      type="text"
                      disabled={!editMode}
                      value={profileData.state}
                      onChange={(e) => setProfileData({ ...profileData, state: e.target.value })}
                      className="p-2.5 rounded-lg input-field text-slate-200 disabled:opacity-60"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.village') || 'Village/Town Name'}</label>
                    <input
                      type="text"
                      disabled={!editMode}
                      value={profileData.village}
                      onChange={(e) => setProfileData({ ...profileData, village: e.target.value })}
                      placeholder="Kumarakom"
                      className="p-2.5 rounded-lg input-field text-slate-200 disabled:opacity-60"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.farmSize') || 'Farm Land Size (Acres)'}</label>
                    <input
                      type="text"
                      disabled={!editMode}
                      value={profileData.farmSize}
                      onChange={(e) => setProfileData({ ...profileData, farmSize: e.target.value })}
                      placeholder="2.5"
                      className="p-2.5 rounded-lg input-field text-slate-200 disabled:opacity-60"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.primaryCrops') || 'Primary Cultivated Crop'}</label>
                    <select
                      disabled={!editMode}
                      value={profileData.primaryCrop || 'Coconut'}
                      onChange={(e) => setProfileData({ ...profileData, primaryCrop: e.target.value })}
                      className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200 disabled:opacity-60 font-sans"
                    >
                      {['Coconut', 'Paddy', 'Rubber', 'Banana', 'Pepper', 'Cardamom', 'Coffee', 'Tea', 'Ginger', 'Turmeric', 'Arecanut', 'Cashew', 'Cocoa', 'Tapioca'].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Soil Type</label>
                    <select
                      disabled={!editMode}
                      value={profileData.soilType || 'Loamy'}
                      onChange={(e) => setProfileData({ ...profileData, soilType: e.target.value })}
                      className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200 disabled:opacity-60 font-sans"
                    >
                      <option value="Loamy">Loamy / Alluvial</option>
                      <option value="Clay">Clay / Heavy Soil</option>
                      <option value="Laterite">Laterite (Hill side)</option>
                      <option value="Red Soil">Red Soil</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Irrigation Source</label>
                    <select
                      disabled={!editMode}
                      value={profileData.irrigationType || 'Well'}
                      onChange={(e) => setProfileData({ ...profileData, irrigationType: e.target.value })}
                      className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200 disabled:opacity-60 font-sans"
                    >
                      <option value="Well">Open Well</option>
                      <option value="Borewell">Borewell</option>
                      <option value="Canal">Canal System</option>
                      <option value="Rainfed">Rainfed only</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Farming Experience (Years)</label>
                    <input
                      type="number"
                      disabled={!editMode}
                      value={profileData.farmingExperience || ''}
                      onChange={(e) => setProfileData({ ...profileData, farmingExperience: e.target.value })}
                      className="p-2.5 rounded-lg input-field text-slate-200 disabled:opacity-60"
                    />
                  </div>
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('profile.address') || 'Mailing Address'}</label>
                    <textarea
                      disabled={!editMode}
                      rows={2}
                      value={profileData.mailingAddress}
                      onChange={(e) => setProfileData({ ...profileData, mailingAddress: e.target.value })}
                      placeholder="Green Valley Villa, Kumarakom..."
                      className="p-2.5 rounded-lg input-field text-slate-200 resize-none disabled:opacity-60"
                    />
                  </div>
                </>
              )}

            </div>

            {/* Profile Action Buttons */}
            {editMode && (
              <div className="flex justify-between items-center border-t border-emerald-950/15 pt-4 mt-2">
                <button
                  type="button"
                  onClick={() => { setEditMode(false); fetchProfile(); }}
                  className="px-5 py-2 rounded-xl bg-slate-800 text-slate-400 cursor-pointer font-bold"
                >
                  {t('common.cancel') || 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl btn-primary text-slate-100 cursor-pointer font-bold flex items-center gap-1.5 shadow-[0_0_20px_rgba(16,185,129,0.25)]"
                >
                  <Save className="w-4 h-4" />
                  <span>{t('profile.saveBtn') || 'Save Profile'}</span>
                </button>
              </div>
            )}
          </form>

          {/* Password Reset Section */}
          <div className="glass-panel rounded-3xl p-6 flex flex-col gap-4">
            <button
              onClick={() => setShowPasswordBox(!showPasswordBox)}
              className="flex justify-between items-center w-full text-xs font-bold text-slate-100 focus:outline-none cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Key className="w-4 h-4 text-emerald-400" />
                Change Password
              </span>
              <span className="text-slate-500 font-semibold">{showPasswordBox ? 'Collapse' : 'Expand'}</span>
            </button>

            {showPasswordBox && (
              <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4 text-xs font-semibold mt-2 border-t border-slate-900 pt-4 animate-fade-in">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Current Password</label>
                    <input
                      type="password" required value={passwords.currentPassword}
                      onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                      placeholder="••••••••"
                      className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">New Password</label>
                    <input
                      type="password" required value={passwords.newPassword}
                      onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                      placeholder="Min 6 characters..."
                      className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">Confirm New Password</label>
                    <input
                      type="password" required value={passwords.confirmPassword}
                      onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                      placeholder="Re-enter password..."
                      className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto self-end px-5 py-2.5 rounded-xl btn-primary text-slate-100 font-bold cursor-pointer"
                >
                  Update Password
                </button>
              </form>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
