import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { Landmark, ArrowRight, CheckCircle2, AlertCircle, Clock, FileText, HelpCircle, ListFilter, ShieldCheck, Trash2 } from 'lucide-react';

export default function GovernmentSchemes() {
  const { token } = useAuth();
  const { t } = useI18n();

  const [schemes, setSchemes] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedScheme, setSelectedScheme] = useState(null);
  
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const schemesPerPage = 3;

  const getSchemeUrl = (id) => {
    if (!id) return 'https://www.myscheme.gov.in/';
    const lowercaseId = id.toLowerCase();
    if (lowercaseId.includes('kcc')) {
      return 'https://www.myscheme.gov.in/schemes/kcc';
    }
    if (lowercaseId.includes('pmkisan')) {
      return 'https://pmkisan.gov.in/';
    }
    if (lowercaseId.includes('pmfby')) {
      return 'https://pmfby.gov.in/';
    }
    if (lowercaseId.includes('shc')) {
      return 'https://www.myscheme.gov.in/schemes/shc';
    }
    if (lowercaseId.includes('pmksy')) {
      return 'https://www.myscheme.gov.in/schemes/pmksy-mi';
    }
    if (lowercaseId.includes('smam')) {
      return 'https://www.myscheme.gov.in/schemes/smam';
    }
    return 'https://www.myscheme.gov.in/';
  };

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const schemesRes = await api.getSchemes(token);
      const appsRes = await api.getMyApplications(token);
      
      if (schemesRes.success) setSchemes(schemesRes.data);
      if (appsRes.success) setApplications(appsRes.data);
    } catch (err) {
      console.error('Error fetching schemes data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleDirectApply = async (scheme) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.applyScheme({
        scheme_id: scheme.id,
        details: 'Applied via official government portal.'
      }, token);

      if (res.success) {
        setSuccessMsg(`Your application for "${scheme.name}" has been registered successfully!`);
        // Refresh application history
        const appsRes = await api.getMyApplications(token);
        if (appsRes.success) setApplications(appsRes.data);
      } else {
        setErrorMsg(res.message || 'Failed to submit scheme application.');
      }
    } catch (err) {
      setErrorMsg('A network error occurred. Please try again.');
    }
  };

  const handleDeleteApplication = async (appId) => {
    if (!window.confirm('Are you sure you want to cancel and remove this application?')) {
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.deleteSchemeApplication(appId, token);
      if (res.success) {
        setSuccessMsg('Your application was cancelled successfully!');
        // Refresh application history
        const appsRes = await api.getMyApplications(token);
        if (appsRes.success) setApplications(appsRes.data);
      } else {
        setErrorMsg(res.message || 'Failed to cancel application.');
      }
    } catch (err) {
      setErrorMsg('A network error occurred. Please try again.');
    }
  };

  const getApplicationStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
        return (
          <span className="px-2 py-0.5 rounded-full bg-green-50 border border-green-200 text-green-700 text-[10px] font-bold">
            Approved
          </span>
        );
      case 'Rejected':
        return (
          <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold">
            Rejected
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full bg-yellow-50 border border-yellow-200 text-yellow-700 text-[10px] font-bold flex items-center gap-1">
            <Clock className="w-3 h-3" /> Pending
          </span>
        );
    }
  };

  const indexOfLastScheme = currentPage * schemesPerPage;
  const indexOfFirstScheme = indexOfLastScheme - schemesPerPage;
  const currentSchemes = schemes.slice(indexOfFirstScheme, indexOfLastScheme);
  const totalPages = Math.ceil(schemes.length / schemesPerPage);

  return (
    <div className="flex flex-col gap-8 max-w-5xl mx-auto w-full text-slate-800 animate-in fade-in duration-300">
      
      {/* Header Banner */}
      <div className="flex flex-col gap-1.5 border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-emerald-800 flex items-center gap-3">
          <Landmark className="w-8 h-8 text-emerald-600" />
          <span>Government Schemes Portal</span>
        </h1>
        <p className="text-gray-500 text-sm">
          Browse and apply for financial assistance, subsidies, insurance, and equipment schemes tailored for your farm.
        </p>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-emerald-600 animate-spin"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Schemes List Column */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <h2 className="text-lg font-bold text-slate-900 border-b border-gray-100 pb-2">Available Support Schemes</h2>
            
            {currentSchemes.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-gray-200 flex flex-col items-center gap-3">
                <Landmark className="w-8 h-8 text-gray-400" />
                <p className="font-bold text-slate-700">No active schemes found</p>
                <p className="text-xs text-gray-400">Please check back later or consult local Krishi Bhavan.</p>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-4">
                  {currentSchemes.map(sch => (
                    <div 
                      key={sch.id}
                      className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition flex flex-col gap-3 justify-between"
                    >
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">{sch.name}</h3>
                        <p className="text-xs text-gray-500 line-clamp-2 mt-1">{sch.description}</p>
                      </div>

                      <div className="flex justify-between items-center mt-2 border-t border-gray-50 pt-3">
                        <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-100 font-extrabold px-2.5 py-1 rounded">
                          Direct Application
                        </span>
                        
                        <button
                          onClick={() => {
                            setSelectedScheme(sch);
                            setErrorMsg('');
                            setSuccessMsg('');
                          }}
                          className="flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                        >
                          <span>View Details & Apply</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between bg-white border border-gray-200 p-3 rounded-2xl shadow-sm mt-4">
                    <button
                      type="button"
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                    >
                      &larr; Previous Page
                    </button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          className={`w-8.5 h-8.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center ${
                            currentPage === page
                              ? 'bg-emerald-600 text-white shadow-md'
                              : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                    >
                      Next Page &rarr;
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Applications History Column */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <h2 className="text-lg font-bold text-slate-900 border-b border-gray-100 pb-2">Your Applications</h2>
            
            {applications.length === 0 ? (
              <div className="bg-slate-50 rounded-2xl p-8 text-center border border-gray-200 border-dashed text-gray-400">
                <FileText className="w-6 h-6 mx-auto mb-2 text-gray-400" />
                <p className="text-xs font-bold">No active applications</p>
                <p className="text-[10px] text-gray-400 mt-1">Submit an application form to list your status here.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {applications.map(app => (
                  <div key={app.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col gap-2 relative group pr-8">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">{app.schemeName}</span>
                      {getApplicationStatusBadge(app.status)}
                    </div>
                    <span className="text-[10px] text-gray-400 font-mono">Submitted: {new Date(app.createdAt).toLocaleDateString()}</span>
                    {app.details && (
                      <p className="text-[10px] text-gray-500 bg-slate-50 p-2.5 rounded border border-gray-100 italic">
                        "{app.details}"
                      </p>
                    )}
                    
                    <button
                      type="button"
                      onClick={() => handleDeleteApplication(app.id)}
                      className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title="Cancel Application"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Detail Modal Overlay */}
      {selectedScheme && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-6 shadow-2xl animate-in scale-in duration-200 border border-gray-100">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-gray-100 pb-4 gap-4">
              <div>
                <span className="text-[9px] uppercase tracking-widest font-mono text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Scheme Information Card</span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1">{selectedScheme.name}</h3>
              </div>
              <button 
                onClick={() => setSelectedScheme(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-gray-400 hover:text-slate-600 transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex flex-col gap-5 text-sm font-normal leading-relaxed text-slate-600">
              <div>
                <strong className="text-slate-950 block mb-1">Description</strong>
                <p>{selectedScheme.description}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100/50">
                  <strong className="text-emerald-950 block mb-1">Eligibility Criteria</strong>
                  <p className="text-xs">{selectedScheme.eligibility}</p>
                </div>
                <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100/50">
                  <strong className="text-blue-950 block mb-1">Financial Benefits</strong>
                  <p className="text-xs">{selectedScheme.benefits}</p>
                </div>
              </div>

              <div>
                <strong className="text-slate-950 block mb-1">Required Documents</strong>
                <p className="text-xs bg-slate-50 p-3 rounded-xl border border-gray-100 font-medium">
                  {selectedScheme.required_documents}
                </p>
              </div>

              <div>
                <strong className="text-slate-950 block mb-1">Application Instructions</strong>
                <p className="text-xs">{selectedScheme.instructions}</p>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 mt-2">
                <button
                  onClick={() => setSelectedScheme(null)}
                  className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold transition hover:bg-gray-50"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    const url = getSchemeUrl(selectedScheme.id);
                    window.open(url, '_blank', 'noopener,noreferrer');
                    handleDirectApply(selectedScheme);
                    setSelectedScheme(null);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold transition hover:bg-emerald-700 flex items-center gap-1 shadow-lg shadow-emerald-600/10"
                >
                  <span>Apply Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

function X(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
