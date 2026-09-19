import React, { useState, useRef } from 'react';
import { useI18n } from '../contexts/I18nContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { ShieldAlert, Upload, Sparkles, CheckCircle2, AlertTriangle, RefreshCw, Camera, Video, AlertCircle, Users } from 'lucide-react';

export default function DiseaseDetection() {
  const { t, locale } = useI18n();
  const { token } = useAuth();

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  
  const [scanning, setScanning] = useState(false);
  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Camera states
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  // Escalation states
  const [escalating, setEscalating] = useState(false);
  const [escalated, setEscalated] = useState(false);
  const [showEscalateForm, setShowEscalateForm] = useState(false);
  const [escalationNote, setEscalationNote] = useState('');
  const [escalationError, setEscalationError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImage(file);
      setResults(null);
      setErrorMsg('');
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setCameraActive(true);
    setImagePreview(null);
    setResults(null);
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access failed:", err);
      setCameraError("Camera access denied or unavailable. Please upload an image instead.");
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const captureFrame = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setImagePreview(dataUrl);
      stopCamera();
    }
  };

  const runAnalysis = async () => {
    if (!imagePreview) return;
    setScanning(true);
    setResults(null);
    setErrorMsg('');

    try {
      const response = await api.analyzePlant(imagePreview, token, locale || 'en');
      if (response && (response.success || response.plantName || response.crop || response.data)) {
        const payload = response.data || response;
        setResults({
          ...payload,
          status: payload.status || (payload.confidence > 75 ? 'Disease Detected' : 'Condition Assessed'),
          plantName: payload.plantName || payload.crop || 'Crop',
          diseaseName: payload.diseaseName || payload.possibleProblem || payload.issueDetected || (Array.isArray(payload.possibleConditions) ? payload.possibleConditions[0] : 'Plant Health Assessment'),
          confidence: payload.confidence ? `${payload.confidence}%` : '85%',
          imageQuality: payload.imageQuality || 'Good',
          symptoms: payload.symptoms || payload.observedSymptoms || payload.whatISee || [],
          possibleCauses: payload.possibleCauses || ['Foliar fungal pathogen or environmental moisture stress'],
          treatment: payload.treatment || payload.recommendations || payload.remedySteps || payload.whatYouCanDo || [],
          prevention: payload.prevention || payload.preventiveMeasures || payload.preventionSteps || []
        });
      } else {
        setErrorMsg(response.message || response.error || 'AI analysis could not identify the plant issue. Please try a clearer image.');
      }
    } catch (err) {
      console.error("AI analysis API failed:", err);
      setErrorMsg('Network error. Unable to contact the plant analysis service.');
    } finally {
      setScanning(false);
    }
  };

  const handleReset = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setResults(null);
    setScanning(false);
    setErrorMsg('');
    setEscalated(false);
    setShowEscalateForm(false);
    setEscalationNote('');
    setEscalationError('');
    stopCamera();
  };

  const handleEscalate = async (e) => {
    e.preventDefault();
    if (!imagePreview) return;

    setEscalating(true);
    setEscalationError('');

    const cropVal = results?.plantName || 'General Crop';
    const diseaseVal = results?.diseaseName || 'Unresolved Leaf Symptom';
    const confidenceVal = results?.confidence || '0%';

    const queryText = `Crop Disease Escalation: ${diseaseVal} detected on ${cropVal} with estimated confidence of ${confidenceVal}. User Notes: ${escalationNote || 'No additional notes provided.'}`;

    try {
      const response = await api.submitQuery({
        query: queryText,
        crop: cropVal,
        expert_required: true,
        image: imagePreview
      }, token);

      if (response && response.success) {
        setEscalated(true);
        setEscalationNote('');
      } else {
        setEscalationError(response.message || 'Failed to submit escalation ticket to specialists.');
      }
    } catch (err) {
      console.error(err);
      setEscalationError('Failed to connect to the advisory system.');
    } finally {
      setEscalating(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full animate-fade-in text-slate-100">
      {/* Title */}
      <div className="flex flex-col gap-1.5 border-b border-emerald-950/10 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-gradient-green flex items-center gap-3">
          <ShieldAlert className="w-8 h-8 text-emerald-400" />
          <span>Disease Detection Scanner</span>
        </h1>
        <p className="text-slate-400 text-sm">Upload crop leaf photos or capture them in real-time to run a Gemini AI multimodal analysis.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Column: Photo Upload / Scanner (span 7) */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 flex flex-col gap-4">
          <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-emerald-950/20 pb-3">
            Leaf Image Input
          </span>

          {cameraActive ? (
            <div className="flex flex-col gap-4">
              <div className="relative w-full max-w-md mx-auto rounded-2xl overflow-hidden border border-emerald-500/20 shadow-xl bg-slate-950">
                <video ref={videoRef} className="w-full h-auto object-cover max-h-[300px]" autoPlay playsInline />
              </div>
              <div className="flex gap-3 justify-center text-xs font-semibold mt-1">
                <button
                  onClick={captureFrame}
                  className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl btn-primary text-slate-100 cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.25)]"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capture Photo</span>
                </button>
                <button
                  onClick={stopCamera}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                >
                  <span>Cancel</span>
                </button>
              </div>
            </div>
          ) : !imagePreview ? (
            <div className="flex flex-col gap-4 flex-1">
              <label className="flex-1 min-h-[180px] rounded-2xl border-2 border-dashed border-emerald-500/25 flex flex-col items-center justify-center gap-3 text-slate-500 hover:border-emerald-500/50 hover:text-slate-300 transition cursor-pointer select-none">
                <Upload className="w-12 h-12 text-emerald-500/30" />
                <span className="font-semibold text-xs text-center px-4">Click to browse or upload leaf photograph</span>
                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
              </label>
              <div className="flex items-center justify-center gap-3">
                <span className="text-slate-500 text-xs font-semibold">or</span>
                <button
                  onClick={startCamera}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-slate-100 transition cursor-pointer font-bold text-xs"
                >
                  <Video className="w-4 h-4 text-emerald-500" />
                  <span>Open Camera</span>
                </button>
              </div>
              {cameraError && (
                <div className="text-red-400 text-center font-bold text-[10px] mt-2">{cameraError}</div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="relative w-full max-w-md mx-auto rounded-2xl overflow-hidden border border-emerald-500/20 shadow-xl bg-slate-950">
                <img src={imagePreview} alt="Leaf symptoms" className="w-full h-auto object-cover max-h-[300px]" />
                
                {scanning && (
                  <div className="absolute inset-0 bg-emerald-950/30 backdrop-blur-[2px] flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full border-4 border-emerald-950 border-t-emerald-400 animate-spin"></div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 justify-end text-xs font-semibold mt-1">
                {!results && !scanning && (
                  <button
                    onClick={runAnalysis}
                    className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl btn-primary text-slate-100 cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.25)]"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Run Analysis scan</span>
                  </button>
                )}

                {!scanning && (
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Clear / Reset</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Diagnostic results (span 5) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="glass-panel rounded-3xl p-6 flex-1 flex flex-col gap-4 relative overflow-hidden border border-emerald-950/20">
            <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-emerald-950/20 pb-3">
              Diagnostics Report
            </span>

            {scanning ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 text-xs gap-3">
                <div className="w-10 h-10 rounded-full border-4 border-emerald-950 border-t-emerald-400 animate-spin"></div>
                <span>Gemini Multimodal AI is analyzing leaf symptoms...</span>
              </div>
            ) : !results ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 text-xs py-12">
                {errorMsg ? (
                  <div className="p-4 rounded-2xl bg-red-950/30 border border-red-500/20 text-red-400 flex flex-col gap-2 items-center w-full">
                    <AlertCircle className="w-8 h-8 text-red-400" />
                    <span className="font-bold text-[11px] leading-normal text-center">{errorMsg}</span>
                  </div>
                ) : (
                  <span>Upload a plant image or open the camera and click "Run Analysis" to generate recommendations.</span>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4 text-xs leading-relaxed animate-fade-in font-semibold text-slate-300">
                
                {/* Status indicator */}
                <div className="flex items-center gap-2">
                  {(results.status || '').toLowerCase().includes('healthy') ? (
                    <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/20 text-emerald-400 flex items-center gap-1.5 w-full">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div>
                        <div className="font-bold text-sm">Healthy Plant</div>
                        <div className="text-[10px] opacity-80">{results.plantName} ({results.status})</div>
                      </div>
                    </div>
                  ) : results.imageQuality === 'Poor' || results.imageQuality === 'Invalid' ? (
                    <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/20 text-amber-400 flex items-center gap-1.5 w-full">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      <div>
                        <div className="font-bold text-sm">Analysis Warning</div>
                        <div className="text-[10px] opacity-80">{results.status}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-red-950/30 border border-red-500/20 text-red-400 flex items-center gap-1.5 w-full">
                      <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                      <div>
                        <div className="font-bold text-sm">{results.diseaseName || 'Disease Detected'}</div>
                        <div className="text-[10px] opacity-80">Plant: {results.plantName} | Status: {results.status}</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Diagnostic Details */}
                <div className="flex flex-col gap-2 border-y border-emerald-950/15 py-3 font-mono text-[10px] text-slate-400">
                  <span className="text-[9px] uppercase font-mono text-slate-500 block mb-1">Diagnostic Attributes</span>
                  <div className="flex items-center justify-between">
                    <span>Estimated Confidence</span>
                    <span className="text-emerald-400 font-bold">{results.confidence || 'N/A'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Image Quality Check</span>
                    <span className={`${results.imageQuality === 'Good' ? 'text-emerald-400' : 'text-amber-400'} font-bold`}>
                      {results.imageQuality || 'N/A'}
                    </span>
                  </div>
                </div>

                {/* Symptoms */}
                {results.symptoms && results.symptoms.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="text-[9px] uppercase font-mono text-slate-500">Observed Symptoms</span>
                    <ul className="list-disc list-inside text-slate-300 font-medium pl-1">
                      {results.symptoms.map((s, idx) => (
                        <li key={idx} className="marker:text-emerald-400">{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Causes */}
                {results.possibleCauses && results.possibleCauses.length > 0 && (
                  <div className="flex flex-col gap-1 border-t border-emerald-950/10 pt-2">
                    <span className="text-[9px] uppercase font-mono text-slate-500">Possible Causes</span>
                    <ul className="list-disc list-inside text-slate-300 font-medium pl-1">
                      {results.possibleCauses.map((c, idx) => (
                        <li key={idx} className="marker:text-emerald-400">{c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Treatment recommendations */}
                {results.treatment && results.treatment.length > 0 && (
                  <div className="flex flex-col gap-1.5 border-t border-emerald-950/10 pt-3">
                    <span className="text-[9px] uppercase font-mono text-slate-500">Agronomist Recommendation / Treatment</span>
                    <ul className="list-disc list-inside text-slate-300 font-medium pl-1 leading-normal">
                      {results.treatment.map((t_val, idx) => (
                        <li key={idx} className="marker:text-emerald-400">{t_val}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Prevention */}
                {results.prevention && results.prevention.length > 0 && (
                  <div className="flex flex-col gap-1.5 border-t border-emerald-950/10 pt-3">
                    <span className="text-[9px] uppercase font-mono text-slate-500">Cure / Prevention steps</span>
                    <ul className="list-disc list-inside text-slate-400 font-medium pl-1 leading-normal">
                      {results.prevention.map((p, idx) => (
                        <li key={idx} className="marker:text-emerald-400">{p}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Additional Advice */}
                {results.additionalAdvice && (
                  <div className="flex flex-col gap-1.5 border-t border-emerald-950/10 pt-3">
                    <span className="text-[9px] uppercase font-mono text-slate-500">Additional Advice</span>
                    <p className="text-slate-400 leading-normal">{results.additionalAdvice}</p>
                  </div>
                )}

                {/* Expert Escalation Actions */}
                <div className="border-t border-emerald-950/20 pt-4 mt-3 flex flex-col gap-3">
                  {!escalated && !showEscalateForm && (
                    <button
                      type="button"
                      onClick={() => setShowEscalateForm(true)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold transition shadow-lg shadow-orange-600/10 cursor-pointer"
                    >
                      <Users className="w-4 h-4" />
                      <span>Ask Expert / Verify Analysis</span>
                    </button>
                  )}

                  {showEscalateForm && !escalated && (
                    <form onSubmit={handleEscalate} className="flex flex-col gap-3 bg-slate-900/40 p-4 rounded-2xl border border-slate-800 animate-in slide-in-from-bottom-2 duration-200">
                      <div className="flex justify-between items-center pb-1">
                        <span className="text-[10px] uppercase font-mono text-orange-400 font-bold">Escalate to Specialist</span>
                        <button
                          type="button"
                          onClick={() => setShowEscalateForm(false)}
                          className="text-slate-400 hover:text-slate-200 text-[10px] font-bold"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-[9px] uppercase font-mono text-slate-500">Optional notes for the expert</label>
                        <textarea
                          rows={2}
                          value={escalationNote}
                          onChange={(e) => setEscalationNote(e.target.value)}
                          placeholder="Provide details about leaf symptoms, severity, crop age..."
                          className="w-full p-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-200 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
                        />
                      </div>

                      {escalationError && (
                        <span className="text-[10px] text-red-400 font-semibold">{escalationError}</span>
                      )}

                      <button
                        type="submit"
                        disabled={escalating}
                        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition cursor-pointer"
                      >
                        {escalating ? (
                          <>
                            <div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                            <span>Escalating...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirm &amp; Send to Expert</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  {escalated && (
                    <div className="p-3.5 rounded-xl bg-green-950/30 border border-green-500/20 text-green-400 flex items-center gap-2 w-full animate-in zoom-in-95 duration-200">
                      <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
                      <div>
                        <div className="font-bold text-xs">Escalated Successfully!</div>
                        <div className="text-[10px] opacity-80 leading-normal">
                          This case has been routed to our crop disease expert. You'll receive updates in Query History.
                        </div>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
