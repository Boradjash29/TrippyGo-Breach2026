// client/src/components/modals/AddActivityModal.jsx  — COMPLETE REPLACEMENT
// What changed: removed the hardcoded mock data, now calls /api/model/activities

import React, { useState, useEffect } from 'react';
import { Search, Loader2, Plus, MapPin, Clock, Star } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { addActivity } from '../../store/tripSlice';
import { addToast } from '../../store/uiSlice';
import API from '../../services/api';

const AddActivityModal = ({ data, onClose }) => {
  const { dayId } = data;
  const { currentTrip } = useSelector(state => state.trip);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [modelDown, setModelDown] = useState(false);
  const [addingId, setAddingId] = useState(null);
  const dispatch = useDispatch();

  const city = currentTrip?.destination || '';
  const dayNumber = currentTrip?.days?.find(d => d.id === dayId)?.dayNumber || 1;

  // Load AI recommendations when modal opens
  useEffect(() => {
    if (city) loadFromModel();
  }, [city]);

  const loadFromModel = async (preferences = '') => {
    setIsSearching(true);
    setModelDown(false);
    try {
      const res = await API.get(`/model/activities?city=${encodeURIComponent(city)}&preferences=${encodeURIComponent(preferences)}`);
      setResults(res.data);
    } catch (err) {
      setModelDown(true);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) { loadFromModel(); return; }
    loadFromModel(query.trim());
  };

  const handleAdd = async (item) => {
    const name = item.activity || item.name;
    setAddingId(name);
    try {
      const payload = {
        type: 'activity',
        name: name,
        duration: item.time_hr ? `${item.time_hr} hours` : null,
        price: item.price || 0,
        location: item.city || city,
        instaScore: item.instaScore || Math.round((item.rating || 0) * 20),
        notes: item.description || '',
        startTime: null,
        endTime: null,
      };
      const res = await API.post(`/trips/${currentTrip.id}/days/${dayId}/activities`, payload);
      dispatch(addActivity({ dayId, activity: res.data }));
      dispatch(addToast({ type: 'success', message: `✅ ${name} added to Day ${dayNumber}` }));
      onClose();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: 'Failed to add activity' }));
    } finally {
      setAddingId(null);
    }
  };

  const scoreColor = (s) =>
    s >= 80 ? 'bg-green-500 text-white' :
    s >= 60 ? 'bg-yellow-400 text-slate-800' :
    s >= 40 ? 'bg-orange-500 text-white' : 'bg-slate-400 text-white';

  return (
    <div className="flex flex-col max-h-[80vh]">
      {/* Header */}
      <div className="p-6 pb-4 border-b border-slate-100">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight mb-1">
          Add Activity — Day {dayNumber}
        </h2>
        <p className="text-xs text-slate-400">AI recommendations from your dataset for {city}</p>

        {/* Search */}
        <form onSubmit={handleSearch} className="relative mt-4">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
            <Search size={18} />
          </div>
          <input 
            type="text" 
            autoFocus
            placeholder={`Search activities in ${city}...`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-[14px_16px_14px_48px] text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50 transition-all font-medium"
          />
          {isSearching && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <Loader2 className="animate-spin text-blue-600" size={18} />
            </div>
          )}
        </form>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {/* Model down warning */}
        {modelDown && !isSearching && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700 mb-2">
            ⚠️ FastAPI model not running. Start it: <code className="bg-amber-100 px-1 rounded">uvicorn main:app --port 8000</code>
          </div>
        )}

        {/* Skeletons */}
        {isSearching && [1,2,3].map(i => (
          <div key={i} className="h-16 bg-slate-100 rounded-2xl animate-pulse" />
        ))}

        {/* Empty */}
        {!isSearching && results.length === 0 && !modelDown && (
          <p className="text-center text-slate-400 text-sm py-10">No activities found for {city}</p>
        )}

        {/* Activity cards */}
        {!isSearching && results.map((item, idx) => {
          const name = item.activity || item.name || 'Unknown';
          const score = item.instaScore || Math.round((item.rating || 0) * 20);
          const isAdding = addingId === name;

          return (
            <div key={idx} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl hover:border-blue-200 hover:bg-blue-50 transition-all group">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="bg-slate-100 p-2 rounded-xl text-slate-500 group-hover:bg-white group-hover:text-blue-600 transition-all shrink-0">
                  <MapPin size={20} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-800 truncate">{name}</h4>
                    <span className={`shrink-0 text-[10px] font-black px-1.5 py-0.5 rounded-full ${scoreColor(score)}`}>{score}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    {item.time_hr && (
                      <span className="flex items-center gap-0.5 text-[10px] text-slate-400">
                        <Clock size={10} /> {item.time_hr}h
                      </span>
                    )}
                    {item.price != null && (
                      <span className="text-[10px] font-bold text-green-600">
                        ₹{Number(item.price).toLocaleString('en-IN')}
                      </span>
                    )}
                    {item.rating && (
                      <span className="flex items-center gap-0.5 text-[10px] text-amber-500">
                        <Star size={10} fill="currentColor" /> {item.rating}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400">{item.city}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => handleAdd(item)}
                disabled={isAdding}
                className="bg-blue-600 p-2 rounded-xl text-white hover:scale-110 active:scale-95 shadow-md shadow-blue-100 transition-all disabled:opacity-60 shrink-0 ml-2"
              >
                {isAdding ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-slate-100">
        <button 
          onClick={onClose}
          className="w-full bg-slate-900 text-white font-bold py-3 rounded-2xl text-sm transition-all hover:bg-slate-800 active:scale-[0.98]"
        >
          Done
        </button>
      </div>
    </div>
  );
};

export default AddActivityModal;
