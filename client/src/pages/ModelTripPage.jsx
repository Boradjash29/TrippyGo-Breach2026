// client/src/pages/ModelTripPage.jsx  — NEW FILE
// Route: /plan
// This page uses the FastAPI RAG model to plan a full trip

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  Plane, Train, BedDouble, Sparkles, MapPin, Calendar,
  IndianRupee, ArrowRight, Loader2, AlertCircle, Clock, Star, RefreshCw,
} from 'lucide-react';
import { setCurrentTrip } from '../store/tripSlice';
import { addToast } from '../store/uiSlice';
import API from '../services/api';

function Skeleton() {
  return <div className="h-16 bg-slate-100 rounded-xl animate-pulse" />;
}

export default function ModelTripPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [step, setStep] = useState(1); // 1=form, 2=preview, 3=generating

  const [form, setForm] = useState({
    source: '',
    destination: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    budget: 'moderate',
    preferences: '',
    categories: {
      activities: true,
      hotels: true,
      flights: true,
      trains: true,
    }
  });

  const [activities, setActivities]   = useState([]);
  const [hotels,     setHotels]       = useState([]);
  const [flights,    setFlights]      = useState([]);
  const [trains,     setTrains]       = useState([]);
  const [pinned,     setPinned]       = useState({ activities: [], hotels: [], flights: [], trains: [] });
  const [loading,    setLoading]      = useState(false);
  const [error,      setError]        = useState('');
  const [formErr,    setFormErr]      = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox' && name.startsWith('cat_')) {
      const cat = name.replace('cat_', '');
      setForm(p => ({ ...p, categories: { ...p.categories, [cat]: checked } }));
    } else {
      setForm(p => ({ ...p, [name]: value }));
    }
    setFormErr('');
  };

  const handleNext = async () => {
    if (!form.destination.trim()) { setFormErr('Please enter a destination city.'); return; }
    
    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    if (end < start) { setFormErr('End date cannot be before start date.'); return; }
    
    setStep(2);
    await loadPreview();
  };

  const loadPreview = async () => {
    setLoading(true);
    setError('');
    setActivities([]); setHotels([]); setFlights([]); setTrains([]);
    setPinned({ activities: [], hotels: [], flights: [], trains: [] });
    
    try {
      const dest = encodeURIComponent(form.destination);
      const src  = encodeURIComponent(form.source);

      const promises = [];
      if (form.categories.activities) promises.push(API.get(`/model/activities?city=${dest}&budget=${form.budget}&preferences=${encodeURIComponent(form.preferences)}`).then(r => ({ type: 'activities', data: r.data })));
      if (form.categories.hotels)     promises.push(API.get(`/model/hotels?city=${dest}&budget=${form.budget}`).then(r => ({ type: 'hotels', data: r.data })));
      if (form.source) {
        if (form.categories.flights)  promises.push(API.get(`/model/flights?from=${src}&to=${dest}`).then(r => ({ type: 'flights', data: r.data })));
        if (form.categories.trains)   promises.push(API.get(`/model/trains?from=${src}&to=${dest}`).then(r => ({ type: 'trains', data: r.data })));
      }

      const results = await Promise.allSettled(promises);
      
      let anySuccess = false;
      results.forEach(res => {
        if (res.status === 'fulfilled') {
          anySuccess = true;
          const { type, data } = res.value;
          if (type === 'activities') setActivities(data);
          if (type === 'hotels')     setHotels(data);
          if (type === 'flights')    setFlights(data);
          if (type === 'trains')     setTrains(data);
        }
      });

      if (!anySuccess && (form.categories.activities || form.categories.hotels)) {
        setError('FastAPI model not running. Start it: uvicorn main:app --port 8000 --reload');
      }
    } catch {
      setError('Could not reach the model server.');
    } finally {
      setLoading(false);
    }
  };

  const togglePin = (type, item) => {
    const key = item.activity || item.hotel_name || item.flight_number || item.train_no;
    setPinned(p => {
      const exists = p[type].find(i => (i.activity || i.hotel_name || i.flight_number || i.train_no) === key);
      if (exists) {
        return { ...p, [type]: p[type].filter(i => (i.activity || i.hotel_name || i.flight_number || i.train_no) !== key) };
      } else {
        return { ...p, [type]: [...p[type], item] };
      }
    });
  };

  const isPinned = (type, item) => {
    const key = item.activity || item.hotel_name || item.flight_number || item.train_no;
    return pinned[type].some(i => (i.activity || i.hotel_name || i.flight_number || i.train_no) === key);
  };

  const calculateDays = () => {
    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const handleGenerate = async () => {
    setStep(3);
    try {
      const res = await API.post('/model/generate', {
        source:      form.source,
        destination: form.destination,
        days:        calculateDays(),
        budget:      form.budget,
        preferences: form.preferences,
        pinned:      pinned, // Send pinned items to backend
      });
      dispatch(setCurrentTrip(res.data));
      dispatch(addToast({ type: 'success', message: `✈️ Trip to ${form.destination} created!` }));
      navigate(`/itinerary/${res.data.id}`);
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to generate trip. Try again.';
      dispatch(addToast({ type: 'error', message: msg }));
      setStep(2);
    }
  };

  const scoreColor = (s) =>
    s >= 80 ? 'bg-green-500 text-white' :
    s >= 60 ? 'bg-yellow-400 text-slate-800' :
    s >= 40 ? 'bg-orange-500 text-white' : 'bg-slate-400 text-white';

  // ── STEP 1: Form ──────────────────────────────────────────
  if (step === 1) return (
    <div className="max-w-xl mx-auto py-8">
      <div className="mb-8 p-4">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles size={22} className="text-blue-500" />
          <h1 className="text-2xl font-bold text-slate-900">AI Trip Planner</h1>
        </div>
        <p className="text-slate-400 text-sm">
          Our RAG model searches real flights, hotels, trains and activities from your dataset to build your itinerary.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl p-7 shadow-sm space-y-5">

        <div>
          <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Departure City (optional)</label>
          <div className="relative">
            <MapPin size={15} className="absolute left-3.5 top-3 text-slate-400" />
            <input name="source" value={form.source} onChange={handleChange} placeholder="e.g. Mumbai"
              className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-50 outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Destination <span className="text-red-400">*</span></label>
          <div className="relative">
            <MapPin size={15} className="absolute left-3.5 top-3 text-blue-500" />
            <input name="destination" value={form.destination} onChange={handleChange} placeholder="e.g. Paris"
              className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-50 outline-none" />
          </div>
          {formErr && <p className="text-red-500 text-xs mt-1">{formErr}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Start Date</label>
            <div className="relative">
              <Calendar size={15} className="absolute left-3.5 top-3 text-slate-400" />
              <input name="startDate" type="date" value={form.startDate} onChange={handleChange}
                className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-800 focus:border-blue-400 focus:ring-2 focus:ring-blue-50 outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">End Date</label>
            <div className="relative">
              <Calendar size={15} className="absolute left-3.5 top-3 text-slate-400" />
              <input name="endDate" type="date" value={form.endDate} onChange={handleChange}
                className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-800 focus:border-blue-400 focus:ring-2 focus:ring-blue-50 outline-none" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Budget</label>
            <div className="relative">
              <IndianRupee size={15} className="absolute left-3.5 top-3 text-slate-400" />
              <select name="budget" value={form.budget} onChange={handleChange}
                className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-800 focus:border-blue-400 outline-none appearance-none">
                <option value="budget">Budget</option>
                <option value="moderate">Moderate</option>
                <option value="luxury">Luxury</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Include Data</label>
            <div className="flex bg-slate-50 p-1.5 rounded-xl border border-slate-100 h-[43.5px]">
               {Object.keys(form.categories).map(cat => (
                 <label key={cat} title={cat} className={`flex-1 flex items-center justify-center rounded-lg cursor-pointer transition-all ${form.categories[cat] ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>
                   <input type="checkbox" name={`cat_${cat}`} checked={form.categories[cat]} onChange={handleChange} className="hidden" />
                   <span className="text-[9px] font-black uppercase tracking-tighter">{cat.slice(0,3)}</span>
                 </label>
               ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Preferences (optional)</label>
          <textarea name="preferences" value={form.preferences} onChange={handleChange} rows={3}
            placeholder="e.g. I love sightseeing and local street food. Prefer mornings for activities."
            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-50 outline-none resize-none" />
        </div>

        <button onClick={handleNext}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-3.5 rounded-2xl transition-all shadow-md shadow-blue-100 active:scale-[0.98]">
          Preview AI Recommendations <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );

  // ── STEP 3: Generating ────────────────────────────────────
  if (step === 3) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="relative mb-8">
        <div className="w-24 h-24 bg-blue-50 rounded-3xl flex items-center justify-center shadow-lg">
          <Plane size={40} className="text-blue-600 animate-bounce" />
        </div>
        <div className="absolute inset-0 rounded-3xl border-4 border-blue-200 animate-ping opacity-30" />
      </div>
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Building your perfect trip…</h2>
      <p className="text-slate-500 text-sm max-w-sm leading-relaxed">
        The RAG model is searching flights, hotels, trains and activities to create your personalised <strong>{calculateDays()}-day itinerary to {form.destination}</strong>.
      </p>
      <div className="w-64 h-1.5 bg-slate-100 rounded-full mt-8 overflow-hidden">
        <div className="h-full bg-blue-500 rounded-full animate-pulse w-3/4" />
      </div>
    </div>
  );

  // ── STEP 2: Preview ───────────────────────────────────────
  const daysCount = calculateDays();
  const pinnedCount = pinned.activities.length + pinned.hotels.length + pinned.flights.length + pinned.trains.length;

  return (
    <div className="max-w-4xl mx-auto py-6">

      {/* Trip summary */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {form.source ? `${form.source} → ` : ''}{form.destination}
          </h1>
          <p className="text-xs text-slate-400">{daysCount} days · {form.budget} budget {pinnedCount > 0 && <span className="text-blue-600 font-bold ml-2">· {pinnedCount} Pinned</span>}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setStep(1)} className="text-xs border border-slate-200 text-slate-600 px-3 py-2 rounded-xl hover:bg-slate-50">← Edit</button>
          <button onClick={loadPreview} className="flex items-center gap-1.5 text-xs border border-slate-200 text-slate-600 px-3 py-2 rounded-xl hover:bg-slate-50">
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-2xl p-4 mb-6">
          <AlertCircle size={16} className="text-red-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-bold text-red-700">FastAPI model not reachable</p>
            <p className="text-xs text-red-500 mt-0.5">{error}</p>
            <code className="text-xs bg-red-100 px-2 py-0.5 rounded mt-1 inline-block">
              cd fastapi && uvicorn main:app --port 8000 --reload
            </code>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">

        {/* Activities */}
        {form.categories.activities && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
              <Sparkles size={15} className="text-blue-500" /> Activities in {form.destination}
            </h3>
            {loading ? <div className="space-y-2">{[1,2,3,4].map(i=><Skeleton key={i}/>)}</div>
            : activities.length === 0 ? <p className="text-xs text-slate-400 text-center py-6">No activities found</p>
            : <div className="space-y-2">
                {activities.map((a, i) => {
                  const score = a.instaScore || Math.round((a.rating||0)*20);
                  const isP = isPinned('activities', a);
                  return (
                    <div key={i} className={`flex items-start gap-3 rounded-xl p-3 border cursor-pointer transition-all ${isP ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-transparent hover:border-slate-200'}`} onClick={() => togglePin('activities', a)}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-800 truncate">{a.activity}</p>
                          <span className={`shrink-0 text-[9px] font-black px-1.5 rounded-full ${scoreColor(score)}`}>{score}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="text-[10px] text-slate-400 flex items-center gap-0.5"><Clock size={9}/>{a.time_hr}h</span>
                          <span className="text-[10px] text-green-600 font-semibold">₹{Number(a.price).toLocaleString('en-IN')}</span>
                          <span className="text-[10px] text-amber-500 flex items-center gap-0.5"><Star size={9} fill="currentColor"/>{a.rating}</span>
                        </div>
                      </div>
                      {isP && <Sparkles size={12} className="text-blue-500 mt-1 shrink-0 animate-pulse" />}
                    </div>
                  );
                })}
              </div>
            }
          </div>
        )}

        {/* Hotels */}
        {form.categories.hotels && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
              <BedDouble size={15} className="text-blue-500" /> Hotels in {form.destination}
            </h3>
            {loading ? <div className="space-y-2">{[1,2,3].map(i=><Skeleton key={i}/>)}</div>
            : hotels.length === 0 ? <p className="text-xs text-slate-400 text-center py-6">No hotels found</p>
            : <div className="space-y-2">
                {hotels.map((h, i) => {
                  const isP = isPinned('hotels', h);
                  return (
                    <div key={i} className={`flex items-center justify-between rounded-xl p-3 border cursor-pointer transition-all ${isP ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-transparent hover:border-slate-200'}`} onClick={() => togglePin('hotels', h)}>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{h.hotel_name}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          {[...Array(5)].map((_,si)=><Star key={si} size={9} fill={si<Math.round(h.rating)?'#F59E0B':'none'} stroke="#F59E0B"/>)}
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-2 flex items-center gap-2">
                        <div>
                           <p className="text-xs font-black text-slate-900">₹{Number(h.price_per_night).toLocaleString('en-IN')}</p>
                           <p className="text-[9px] text-slate-400">/night</p>
                        </div>
                        {isP && <Sparkles size={12} className="text-blue-500 animate-pulse" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            }
          </div>
        )}

        {/* Flights */}
        {(form.source && form.categories.flights) && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
              <Plane size={15} className="text-blue-500" /> Flights: {form.source} → {form.destination}
            </h3>
            {loading ? <div className="space-y-2">{[1,2,3].map(i=><Skeleton key={i}/>)}</div>
            : flights.length === 0 ? <p className="text-xs text-slate-400 text-center py-6">No flights found</p>
            : <div className="space-y-2">
                {flights.map((f, i) => {
                  const isP = isPinned('flights', f);
                  return (
                    <div key={i} className={`flex items-center justify-between rounded-xl p-3 border cursor-pointer transition-all ${isP ? 'bg-blue-600 border-blue-700 text-white' : 'bg-blue-50 border-transparent hover:border-slate-200'}`} onClick={() => togglePin('flights', f)}>
                      <div className="min-w-0">
                        <p className={`text-xs font-bold ${isP ? 'text-white' : 'text-slate-800'}`}>{f.airline} · {f.flight_number}</p>
                        <p className={`text-[10px] ${isP ? 'text-blue-100' : 'text-slate-400'}`}>{f.departure_cty} → {f.destination_city}</p>
                      </div>
                      <div className="text-right shrink-0 ml-2 flex items-center gap-2">
                        <div>
                          <p className={`text-[10px] flex items-center gap-0.5 justify-end ${isP ? 'text-blue-100' : 'text-slate-400'}`}><Clock size={9}/>{f.duration_hours}h</p>
                          <p className={`text-xs font-black ${isP ? 'text-white' : 'text-slate-900'}`}>₹{Number(f.price).toLocaleString('en-IN')}</p>
                        </div>
                        {isP && <Sparkles size={12} className="text-white animate-pulse" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            }
          </div>
        )}

        {/* Trains */}
        {(form.source && form.categories.trains) && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
              <Train size={15} className="text-green-500" /> Trains: {form.source} → {form.destination}
            </h3>
            {loading ? <div className="space-y-2">{[1,2,3].map(i=><Skeleton key={i}/>)}</div>
            : trains.length === 0 ? <p className="text-xs text-slate-400 text-center py-6">No trains found</p>
            : <div className="space-y-2">
                {trains.map((t, i) => {
                  const isP = isPinned('trains', t);
                  return (
                    <div key={i} className={`flex items-center justify-between rounded-xl p-3 border cursor-pointer transition-all ${isP ? 'bg-green-600 border-green-700 text-white' : 'bg-green-50 border-transparent hover:border-slate-200'}`} onClick={() => togglePin('trains', t)}>
                      <div className="min-w-0">
                        <p className={`text-xs font-bold ${isP ? 'text-white' : 'text-slate-800'}`}>{t.train_name} · #{t.train_no}</p>
                        <p className={`text-[10px] ${isP ? 'text-green-100' : 'text-slate-400'}`}>{t.departure_city} → {t.destination_city}</p>
                      </div>
                      <div className="text-right shrink-0 ml-2 flex items-center gap-2">
                        <div>
                           <p className={`text-[10px] flex items-center gap-0.5 justify-end ${isP ? 'text-green-100' : 'text-slate-400'}`}><Clock size={9}/>{t.duration_hours}h</p>
                           <p className={`text-xs font-black ${isP ? 'text-white' : 'text-slate-900'}`}>₹{Number(t.price).toLocaleString('en-IN')}</p>
                        </div>
                        {isP && <Sparkles size={12} className="text-white animate-pulse" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            }
          </div>
        )}
      </div>

      {/* Generate button */}
      <button onClick={handleGenerate}
        className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-base py-4 rounded-2xl transition-all shadow-lg shadow-blue-100 active:scale-[0.98]">
        <Sparkles size={20} /> {pinnedCount > 0 ? `Generate with ${pinnedCount} Pinned Items` : `Generate Full ${daysCount}-Day Itinerary`}
      </button>
      <p className="text-[11px] text-center text-slate-400 mt-3 font-medium">
        {pinnedCount > 0 ? "AI will prioritize your pinned selections." : "AI will build the best itinerary based on your preferences."}
      </p>
    </div>
  );
}
