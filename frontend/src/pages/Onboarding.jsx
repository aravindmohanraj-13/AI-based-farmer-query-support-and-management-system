import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { Sprout, Settings, Info, Thermometer, Calendar, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function Onboarding() {
  const { user, token, updateUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const isProfileDone = user?.onboardingCompleted || user?.profile_completed || user?.isProfileCompleted;
    if (user && isProfileDone) {
      navigate('/farmer');
    }
  }, [user, navigate]);

  const [wizardStep, setWizardStep] = useState(1);
  const [formData, setFormData] = useState({
    farmSize: '',
    soilType: 'Loamy',
    primaryCrop: 'Coconut',
    district: user?.district || 'Kottayam',
    state: 'Kerala',
    irrigationType: 'Well',
    farmingExperience: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const cropsList = [
    'Coconut', 'Paddy', 'Rubber', 'Banana', 'Pepper', 'Cardamom', 'Coffee', 'Tea',
    'Ginger', 'Turmeric', 'Arecanut', 'Cashew', 'Cocoa', 'Tapioca'
  ];

  const handleNext = () => {
    if (wizardStep === 1) {
      if (!formData.farmSize || !formData.farmingExperience) {
        setError('Please fill in all details.');
        return;
      }
    }
    setError('');
    setWizardStep(prev => prev + 1);
  };

  const handleBack = () => {
    setError('');
    setWizardStep(prev => prev - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.farmSize || !formData.farmingExperience) {
      setError('Please fill in all details.');
      return;
    }
    
    setLoading(true);
    setError('');

    try {
      const response = await api.saveOnboardingWizard(formData, token);
      if (response.success) {
        updateUser({
          ...user,
          onboardingCompleted: true,
          profile_completed: true,
          isProfileCompleted: true,
          district: formData.district
        });
        navigate('/farmer');
      } else {
        setError(response.message || 'Onboarding update failed.');
      }
    } catch (err) {
      setError('Connection to server failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-8 bg-gradient-to-br from-[#F8FFF5] via-[#E8F5E9] to-[#E3F2FD] text-[#1B4332] font-sans">
      <div className="w-full max-w-lg bg-white rounded-[28px] p-8 flex flex-col gap-6 relative overflow-hidden shadow-xl border border-[#E5E7EB] transform hover:scale-[1.01] transition-transform duration-300">
        
        {/* Glow decoration */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#E8F5E9]/50 rounded-full blur-3xl pointer-events-none"></div>

        {/* Brand header */}
        <div className="flex flex-col items-center gap-2 text-center border-b border-[#E5E7EB] pb-5">
          <div className="bg-[#E8F5E9] p-3.5 rounded-2xl border border-[#C8E6C9] flex items-center justify-center shadow-inner">
            <Sprout className="w-7 h-7 text-[#2E7D32] animate-pulse" />
          </div>
          <h2 className="text-xl md:text-2xl font-extrabold tracking-tight text-[#1B4332] mt-2">
            Configure AgriSaarthi Profile
          </h2>
          <p className="text-xs text-[#5F6F52]">
            Customize our RAG advisory models to match your farm soil &amp; conditions
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-[#FFEBEE] border border-[#FFCDD2] text-[#D32F2F] text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {wizardStep === 1 && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Land Holding Size (Acres)</label>
                <input
                  type="number"
                  required
                  step="0.1"
                  placeholder="e.g. 2.5"
                  value={formData.farmSize}
                  onChange={(e) => setFormData({ ...formData, farmSize: e.target.value })}
                  className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#1B4332] focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Farming Experience (Years)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 8"
                  value={formData.farmingExperience}
                  onChange={(e) => setFormData({ ...formData, farmingExperience: e.target.value })}
                  className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#1B4332] focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Soil Type</label>
                <select
                  value={formData.soilType}
                  onChange={(e) => setFormData({ ...formData, soilType: e.target.value })}
                  className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#1B4332] font-semibold focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all cursor-pointer shadow-sm"
                >
                  <option value="Loamy">Loamy / Alluvial</option>
                  <option value="Clay">Clay / Heavy Soil</option>
                  <option value="Laterite">Laterite (Hill side)</option>
                  <option value="Red Soil">Red Soil</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="w-full h-11 rounded-2xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white flex items-center justify-center font-bold text-xs shadow-md cursor-pointer transition-all duration-300 transform active:scale-95"
              >
                <span className="flex items-center gap-1.5">
                  Next Step
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Primary Cultivated Crop</label>
                <select
                  value={formData.primaryCrop}
                  onChange={(e) => setFormData({ ...formData, primaryCrop: e.target.value })}
                  className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#1B4332] font-semibold focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all cursor-pointer shadow-sm"
                >
                  {cropsList.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Irrigation Source</label>
                <select
                  value={formData.irrigationType}
                  onChange={(e) => setFormData({ ...formData, irrigationType: e.target.value })}
                  className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#1B4332] font-semibold focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all cursor-pointer shadow-sm"
                >
                  <option value="Well">Open Well</option>
                  <option value="Borewell">Borewell</option>
                  <option value="Canal">Canal System</option>
                  <option value="Rainfed">Rainfed (no supply)</option>
                </select>
              </div>

              <div className="flex justify-between gap-4">
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex-1 h-11 bg-white border border-[#E5E7EB] hover:bg-[#F8FFF5] hover:border-[#2E7D32] text-[#1B4332] rounded-2xl text-xs font-bold transition cursor-pointer shadow-sm"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 h-11 bg-[#2E7D32] hover:bg-[#1B5E20] text-white rounded-2xl text-xs font-bold transition cursor-pointer shadow-sm transform active:scale-95"
                >
                  Next Step
                </button>
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Farming District</label>
                <select
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#1B4332] font-semibold focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all cursor-pointer shadow-sm"
                >
                  {['Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur', 'Kozhikode', 'Malappuram'].map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">State</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kerala"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#1B4332] focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
                />
              </div>

              <div className="flex justify-between gap-4 mt-2">
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex-1 h-11 bg-white border border-[#E5E7EB] hover:bg-[#F8FFF5] hover:border-[#2E7D32] text-[#1B4332] rounded-2xl text-xs font-bold transition cursor-pointer shadow-sm"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 h-11 bg-[#2E7D32] hover:bg-[#1B5E20] text-white rounded-2xl text-xs font-bold transition shadow-md cursor-pointer flex items-center justify-center transform active:scale-95 disabled:opacity-50"
                >
                  {loading ? (
                    <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Save &amp; Proceed
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
