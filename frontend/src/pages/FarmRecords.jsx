import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { Database, Plus, Edit2, Trash2, Save, X, Calendar, Activity, Sprout, ArrowRightLeft, CheckCircle2, AlertCircle } from 'lucide-react';

export default function FarmRecords() {
  const { token } = useAuth();
  const { t } = useI18n();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  // Form states
  const [cropName, setCropName] = useState('');
  const [landArea, setLandArea] = useState('');
  const [soilType, setSoilType] = useState('');
  const [location, setLocation] = useState('');
  const [plantingDate, setPlantingDate] = useState('');
  const [harvestDate, setHarvestDate] = useState('');
  const [activity, setActivity] = useState('');
  const [status, setStatus] = useState('Vegetative');
  const [notes, setNotes] = useState('');
  const [cropYield, setCropYield] = useState('');

  // Alerts
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Comparison state
  const [activeTab, setActiveTab] = useState('list'); // 'list' or 'compare'
  const [compareId1, setCompareId1] = useState('');
  const [compareId2, setCompareId2] = useState('');

  const fetchRecords = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.getFarmRecords(token);
      if (res.success) {
        setRecords(res.data);
      }
    } catch (e) {
      console.error('Error fetching farm records:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [token]);

  const resetForm = () => {
    setCropName('');
    setLandArea('');
    setSoilType('');
    setLocation('');
    setPlantingDate('');
    setHarvestDate('');
    setActivity('');
    setStatus('Vegetative');
    setNotes('');
    setCropYield('');
    setEditingRecord(null);
    setShowAddForm(false);
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!cropName || !landArea) {
      setErrorMsg('Crop name and Land area are required.');
      return;
    }

    const payload = {
      cropName,
      landArea: parseFloat(landArea) || 0,
      soilType,
      location,
      plantingDate,
      harvestDate,
      activity,
      status,
      notes,
      yield: parseFloat(cropYield) || 0
    };

    try {
      let res;
      if (editingRecord) {
        res = await api.updateFarmRecord(editingRecord.id, payload, token);
      } else {
        res = await api.createFarmRecord(payload, token);
      }

      if (res.success) {
        setSuccessMsg(editingRecord ? 'Record updated successfully!' : 'Record added successfully!');
        resetForm();
        fetchRecords();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(res.message || 'Failed to save farm record.');
      }
    } catch (err) {
      setErrorMsg('Connection error. Please try again.');
    }
  };

  const handleEdit = (rec) => {
    setEditingRecord(rec);
    setCropName(rec.cropName);
    setLandArea(rec.landArea);
    setSoilType(rec.soilType);
    setLocation(rec.location);
    setPlantingDate(rec.plantingDate);
    setHarvestDate(rec.harvestDate);
    setActivity(rec.activity);
    setStatus(rec.status);
    setNotes(rec.notes);
    setCropYield(rec.yield);
    setShowAddForm(true);
    setErrorMsg('');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this farm record?')) return;
    try {
      const res = await api.deleteFarmRecord(id, token);
      if (res.success) {
        setSuccessMsg('Record deleted successfully!');
        fetchRecords();
        // Reset comparisons if deleted
        if (compareId1 === id) setCompareId1('');
        if (compareId2 === id) setCompareId2('');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(res.message || 'Failed to delete record.');
      }
    } catch (err) {
      setErrorMsg('Failed to connect to the server.');
    }
  };

  const getCompareRecord = (id) => records.find(r => r.id === id);

  const compareRecord1 = getCompareRecord(compareId1);
  const compareRecord2 = getCompareRecord(compareId2);

  return (
    <div className="flex flex-col gap-8 max-w-5xl mx-auto w-full text-slate-800 animate-in fade-in duration-300">
      
      {/* Header Banner */}
      <div className="flex flex-col gap-1.5 border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-emerald-800 flex items-center gap-3">
          <Database className="w-8 h-8 text-emerald-600" />
          <span>Farm Records & Land Comparison</span>
        </h1>
        <p className="text-gray-500 text-sm">
          Keep track of crop stages, planting dates, harvest details, and compare your land plots side-by-side.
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

      {/* Tabs Menu */}
      <div className="flex gap-4 border-b border-gray-200 pb-0.5">
        <button
          onClick={() => { setActiveTab('list'); resetForm(); }}
          className={`pb-3 font-extrabold text-sm border-b-2 transition ${
            activeTab === 'list' 
              ? 'border-emerald-600 text-emerald-700' 
              : 'border-transparent text-gray-400 hover:text-slate-700'
          }`}
        >
          Farm Records List
        </button>
        <button
          onClick={() => { setActiveTab('compare'); resetForm(); }}
          className={`pb-3 font-extrabold text-sm border-b-2 transition ${
            activeTab === 'compare' 
              ? 'border-emerald-600 text-emerald-700' 
              : 'border-transparent text-gray-400 hover:text-slate-700'
          }`}
        >
          Land Plot Comparison
        </button>
      </div>

      {activeTab === 'list' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Records grid column */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-gray-100 pb-2">
              <h2 className="text-lg font-bold text-slate-900">Your Crops & Plots</h2>
              {!showAddForm && (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-md shadow-emerald-600/10 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Farm Record</span>
                </button>
              )}
            </div>

            {loading ? (
              <div className="flex justify-center py-10">
                <div className="w-8 h-8 rounded-full border-4 border-slate-200 border-t-emerald-600 animate-spin"></div>
              </div>
            ) : records.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-2xl border border-gray-200 text-gray-400">
                <Sprout className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                <p className="font-bold text-slate-700">No farm records added</p>
                <p className="text-xs text-gray-400 mt-1">Add your crop information to start tracking growth details.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {records.map(rec => (
                  <div key={rec.id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col gap-3">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <span className="text-[10px] uppercase font-mono tracking-wider bg-emerald-50 text-emerald-800 px-2 py-0.5 border border-emerald-100 font-bold rounded">
                          {rec.status}
                        </span>
                        <h3 className="text-base font-extrabold text-slate-900 mt-1.5">{rec.cropName}</h3>
                        <p className="text-xs text-gray-500 font-medium">Land Area: {rec.landArea} cents {rec.location && `| Location: ${rec.location}`}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(rec)}
                          className="p-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-emerald-500/20 text-slate-500 hover:text-emerald-600 transition cursor-pointer"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(rec.id)}
                          className="p-2 rounded-lg bg-red-50/50 border border-red-100 hover:border-red-500/20 text-red-500 hover:text-red-700 transition cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600">
                      <div>
                        <strong className="block text-slate-950 font-bold">Planting Date</strong>
                        <span>{rec.plantingDate ? new Date(rec.plantingDate).toLocaleDateString() : 'N/A'}</span>
                      </div>
                      <div>
                        <strong className="block text-slate-950 font-bold">Expected Harvest</strong>
                        <span>{rec.harvestDate ? new Date(rec.harvestDate).toLocaleDateString() : 'N/A'}</span>
                      </div>
                    </div>

                    {rec.notes && (
                      <p className="text-xs text-gray-500 border-l-2 border-emerald-400 pl-3 italic">
                        "{rec.notes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add / Edit Record Form Column */}
          <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-gray-100 pb-2">
              <h2 className="text-base font-extrabold text-slate-900">
                {editingRecord ? '✏️ Edit Farm Record' : '🌱 New Farm Record'}
              </h2>
              {showAddForm && (
                <button onClick={resetForm} className="p-1 rounded-lg hover:bg-slate-100 text-gray-400 hover:text-slate-600 transition">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {showAddForm || editingRecord ? (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs font-semibold">
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500">Crop Name *</label>
                    <input
                      type="text"
                      value={cropName}
                      onChange={(e) => setCropName(e.target.value)}
                      placeholder="e.g. Banana"
                      className="p-2.5 rounded-lg input-field text-slate-900"
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500">Land Area (cents) *</label>
                    <input
                      type="number"
                      step="any"
                      value={landArea}
                      onChange={(e) => setLandArea(e.target.value)}
                      placeholder="e.g. 50"
                      className="p-2.5 rounded-lg input-field text-slate-900"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500">Soil Type</label>
                    <input
                      type="text"
                      value={soilType}
                      onChange={(e) => setSoilType(e.target.value)}
                      placeholder="e.g. Clayey, Loamy"
                      className="p-2.5 rounded-lg input-field text-slate-900"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500">Plot Location</label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. North field"
                      className="p-2.5 rounded-lg input-field text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500">Planting Date</label>
                    <input
                      type="date"
                      value={plantingDate}
                      onChange={(e) => setPlantingDate(e.target.value)}
                      className="p-2.5 rounded-lg input-field text-slate-900"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500">Expected Harvest</label>
                    <input
                      type="date"
                      value={harvestDate}
                      onChange={(e) => setHarvestDate(e.target.value)}
                      className="p-2.5 rounded-lg input-field text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500">Current Stage</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="p-2.5 rounded-lg input-field text-slate-900"
                    >
                      <option value="Vegetative">Vegetative</option>
                      <option value="Flowering">Flowering</option>
                      <option value="Ripening">Ripening</option>
                      <option value="Harvested">Harvested</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500">Yield Estimate (kg)</label>
                    <input
                      type="number"
                      step="any"
                      value={cropYield}
                      onChange={(e) => setCropYield(e.target.value)}
                      placeholder="e.g. 500"
                      className="p-2.5 rounded-lg input-field text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Farming Activity / Notes</label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Weeding schedules, fertilizer NPK dosages applied, or notes on plant health..."
                    className="p-2.5 rounded-lg input-field text-slate-900"
                  />
                </div>

                <div className="flex justify-end gap-3 mt-1 border-t border-gray-50 pt-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/10 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{editingRecord ? 'Save Changes' : 'Create Record'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <Sprout className="w-6 h-6 mx-auto mb-2 text-gray-400 animate-bounce" />
                <p className="text-xs">Click the Add button to record crop stages, areas, and yields.</p>
              </div>
            )}
          </div>

        </div>
      ) : (
        /* Land Comparison Tab */
        <div className="flex flex-col gap-6">
          <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm flex flex-col gap-4">
            <h2 className="text-base font-extrabold text-slate-900">Select Land Plots to Compare</h2>
            <p className="text-xs text-gray-500 leading-normal">
              Pick two of your registered crops or land records from the selections below to load a side-by-side comparison matrix.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-mono text-slate-500">First Plot / Record</label>
                <select
                  value={compareId1}
                  onChange={(e) => setCompareId1(e.target.value)}
                  className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200"
                >
                  <option value="">-- Choose first plot --</option>
                  {records.map(r => (
                    <option key={r.id} value={r.id}>{r.cropName} ({r.location || 'No Location'} - {r.landArea} cents)</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-mono text-slate-500">Second Plot / Record</label>
                <select
                  value={compareId2}
                  onChange={(e) => setCompareId2(e.target.value)}
                  className="p-2.5 rounded-lg input-field bg-slate-950 text-slate-200"
                >
                  <option value="">-- Choose second plot --</option>
                  {records.map(r => (
                    <option key={r.id} value={r.id}>{r.cropName} ({r.location || 'No Location'} - {r.landArea} cents)</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Comparison Matrix Table */}
          {compareRecord1 && compareRecord2 ? (
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-x-auto animate-in zoom-in-95 duration-200">
              <table className="w-full min-w-[540px] text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-gray-200">
                    <th className="p-4 font-extrabold text-slate-500 w-1/3">Parameters</th>
                    <th className="p-4 font-extrabold text-emerald-800 text-sm w-1/3 border-r border-gray-200">Plot A: {compareRecord1.cropName}</th>
                    <th className="p-4 font-extrabold text-blue-800 text-sm w-1/3">Plot B: {compareRecord2.cropName}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="p-4 font-bold text-slate-900">Crop Type</td>
                    <td className="p-4 border-r border-gray-200">{compareRecord1.cropName}</td>
                    <td className="p-4">{compareRecord2.cropName}</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-900">Land Area (cents)</td>
                    <td className="p-4 border-r border-gray-200 font-bold">{compareRecord1.landArea} cents</td>
                    <td className="p-4 font-bold">{compareRecord2.landArea} cents</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-900">Soil Condition</td>
                    <td className="p-4 border-r border-gray-200">{compareRecord1.soilType || 'Unspecified'}</td>
                    <td className="p-4">{compareRecord2.soilType || 'Unspecified'}</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-900">Location</td>
                    <td className="p-4 border-r border-gray-200">{compareRecord1.location || 'Unspecified'}</td>
                    <td className="p-4">{compareRecord2.location || 'Unspecified'}</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-900">Growth Stage</td>
                    <td className="p-4 border-r border-gray-200">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold border border-emerald-100">
                        {compareRecord1.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold border border-blue-100">
                        {compareRecord2.status}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-900">Planting Date</td>
                    <td className="p-4 border-r border-gray-200">
                      {compareRecord1.plantingDate ? new Date(compareRecord1.plantingDate).toLocaleDateString() : 'Unspecified'}
                    </td>
                    <td className="p-4">
                      {compareRecord2.plantingDate ? new Date(compareRecord2.plantingDate).toLocaleDateString() : 'Unspecified'}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-900">Expected Harvest</td>
                    <td className="p-4 border-r border-gray-200">
                      {compareRecord1.harvestDate ? new Date(compareRecord1.harvestDate).toLocaleDateString() : 'Unspecified'}
                    </td>
                    <td className="p-4">
                      {compareRecord2.harvestDate ? new Date(compareRecord2.harvestDate).toLocaleDateString() : 'Unspecified'}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-900">Yield Estimate</td>
                    <td className="p-4 border-r border-gray-200 font-bold text-emerald-700">{compareRecord1.yield ? `${compareRecord1.yield} kg` : '0 kg'}</td>
                    <td className="p-4 font-bold text-blue-700">{compareRecord2.yield ? `${compareRecord2.yield} kg` : '0 kg'}</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-900">Crop Health / Notes</td>
                    <td className="p-4 border-r border-gray-200 italic text-gray-500 leading-normal">
                      {compareRecord1.notes ? `"${compareRecord1.notes}"` : 'No notes added'}
                    </td>
                    <td className="p-4 italic text-gray-500 leading-normal">
                      {compareRecord2.notes ? `"${compareRecord2.notes}"` : 'No notes added'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-slate-50 p-12 text-center rounded-3xl border border-gray-200 border-dashed text-gray-400">
              <ArrowRightLeft className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <p className="font-bold text-slate-700">Awaiting Plot Selections</p>
              <p className="text-xs text-gray-400 mt-1">Please select both first and second plots to load the metrics comparison.</p>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
