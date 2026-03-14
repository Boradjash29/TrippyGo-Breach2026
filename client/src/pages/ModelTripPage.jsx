import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  Plane, Train, BedDouble, Sparkles, MapPin, Calendar,
  IndianRupee, ArrowRight, Loader2, AlertCircle, Clock, Star, RefreshCw,
  Send, User, Check, ChevronRight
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
  const scrollRef = useRef(null);

  const [step, setStep] = useState(1); // 1=chat, 2=preview, 3=generating
  const [chatStep, setChatStep] = useState(0); // 0=welcome, 1=dest, 2=source, 3=dates, 4=budget, 5=cats, 6=pref, 7=done
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);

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
  const [inputValue, setInputValue]   = useState('');

  // Auto-scroll chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // Chat Sequence Logic
  useEffect(() => {
    if (step !== 1) return;
    
    const botSay = (text, delay = 600) => {
      setIsTyping(true);
      setTimeout(() => {
        setMessages(prev => [...prev, { role: 'bot', content: text }]);
        setIsTyping(false);
      }, delay);
    };

    if (chatStep === 0) {
      botSay("👋 Hi! I'm your TrippyGo AI Assistant. I'll help you plan the perfect trip using our real-world dataset. Where would you like to go?");
      setChatStep(1);
    }
  }, [chatStep, step]);

  const handleUserAnswer = (val, displayVal = null) => {
    const display = displayVal || val;
    setMessages(prev => [...prev, { role: 'user', content: display }]);
    
    // Process answer
    setTimeout(() => {
      if (chatStep === 1) {
        setForm(p => ({ ...p, destination: val }));
        setMessages(prev => [...prev, { role: 'bot', content: `🏙️ ${val} is an amazing choice! And where will you be starting your journey from? (e.g. Mumbai, or type 'None' to skip)` }]);
        setChatStep(2);
      } else if (chatStep === 2) {
        setForm(p => ({ ...p, source: val.toLowerCase() === 'none' ? '' : val }));
        setMessages(prev => [...prev, { role: 'bot', content: `📅 Great. When are you planning to visit?` }]);
        setChatStep(3);
      } else if (chatStep === 3) {
        // value is already updated in form via date inputs
        setMessages(prev => [...prev, { role: 'bot', content: `💰 Got it. What's your preferred budget level for this trip?` }]);
        setChatStep(4);
      } else if (chatStep === 4) {
        setForm(p => ({ ...p, budget: val }));
        setMessages(prev => [...prev, { role: 'bot', content: `🛒 What should I include in your search? Toggle the data types you want.` }]);
        setChatStep(5);
      } else if (chatStep === 5) {
        setMessages(prev => [...prev, { role: 'bot', content: `✨ Finally, tell me any specific preferences or interests (e.g. "I love street food", "No hiking")` }]);
        setChatStep(6);
      } else if (chatStep === 6) {
        setForm(p => ({ ...p, preferences: val }));
        setMessages(prev => [...prev, { role: 'bot', content: `🚀 Perfect! I'm now searching for the best matches in our dataset for you...` }]);
        setChatStep(7);
        setTimeout(() => handleNext(), 1500);
      }
    }, 500);
    
    setInputValue('');
  };

  const handleNext = async () => {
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
        pinned:      pinned,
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

  // ── STEP 1: Conversational Chat ───────────────────────────
  if (step === 1) return (
    <div className="max-w-2xl mx-auto py-8 flex flex-col h-[80vh]">
      <div className="mb-4 flex items-center gap-2 px-4 shrink-0">
        <Sparkles size={22} className="text-blue-500" />
        <h1 className="text-xl font-bold text-slate-900">AI Travel Assistant</h1>
      </div>

      <div className="flex-1 bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col">
        {/* Message Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 scroll-smooth">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
              <div className={`flex gap-3 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-blue-500'}`}>
                  {m.role === 'user' ? <User size={16} /> : <Sparkles size={16} />}
                </div>
                <div className={`rounded-2xl p-4 text-sm leading-relaxed ${m.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-slate-50 text-slate-800 rounded-tl-none border border-slate-100'}`}>
                  {m.content}
                </div>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex gap-1.5">
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" />
              </div>
            </div>
          )}
        </div>

        {/* Morphing Input Area */}
        <div className="p-4 bg-slate-50/50 border-t border-slate-100">
          <div className="max-w-xl mx-auto">
            {chatStep === 1 || chatStep === 2 || chatStep === 6 ? (
              <form className="relative" onSubmit={(e) => { e.preventDefault(); handleUserAnswer(inputValue); }}>
                <input autoFocus value={inputValue} onChange={(e) => setInputValue(e.target.value)}
                  placeholder={chatStep === 1 ? "Where do you want to go?" : chatStep === 2 ? "Leaving from city..." : "Tell me more..."}
                  className="w-full pl-5 pr-12 py-3.5 bg-white border border-slate-200 rounded-2xl text-sm shadow-sm focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all" />
                <button type="submit" disabled={!inputValue.trim()} className="absolute right-2 top-2 p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-30 transition-all active:scale-95">
                  <Send size={18} />
                </button>
              </form>
            ) : chatStep === 3 ? (
              <div className="flex flex-col gap-3 animate-in fade-in zoom-in-95 duration-300">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Start Date</label>
                    <input type="date" value={form.startDate} onChange={(e) => setForm(p=>({...p, startDate: e.target.value}))} className="w-full text-sm outline-none cursor-pointer" />
                  </div>
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">End Date</label>
                    <input type="date" value={form.endDate} onChange={(e) => setForm(p=>({...p, endDate: e.target.value}))} className="w-full text-sm outline-none cursor-pointer" />
                  </div>
                </div>
                <button onClick={() => handleUserAnswer(`${form.startDate} to ${form.endDate}`)} className="w-full py-3 bg-blue-600 text-white rounded-2xl font-bold text-sm hover:bg-blue-700 transition-all">Confirm Dates</button>
              </div>
            ) : chatStep === 4 ? (
              <div className="grid grid-cols-3 gap-2 animate-in slide-in-from-right-4 duration-300">
                {['budget', 'moderate', 'luxury'].map(b => (
                  <button key={b} onClick={() => handleUserAnswer(b)} className="py-3.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/50 transition-all capitalize">
                    {b}
                  </button>
                ))}
              </div>
            ) : chatStep === 5 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm animate-in zoom-in-95 duration-300">
                 <div className="grid grid-cols-2 gap-4 mb-4">
                   {Object.keys(form.categories).map(cat => (
                     <label key={cat} className="flex items-center gap-3 cursor-pointer group">
                       <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${form.categories[cat] ? 'bg-blue-100 text-blue-600' : 'bg-slate-50 text-slate-400'}`}>
                         {cat === 'activities' ? <Sparkles size={18}/> : cat === 'hotels' ? <BedDouble size={18}/> : cat === 'flights' ? <Plane size={18}/> : <Train size={18}/>}
                       </div>
                       <div className="flex-1">
                         <p className="text-xs font-bold text-slate-800 capitalize">{cat}</p>
                         <input type="checkbox" checked={form.categories[cat]} onChange={() => setForm(p=>({...p, categories:{...p.categories, [cat]: !p.categories[cat]}}))} className="hidden" />
                       </div>
                       <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${form.categories[cat] ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-200'}`}>
                         {form.categories[cat] && <Check size={12} />}
                       </div>
                     </label>
                   ))}
                 </div>
                 <button onClick={() => handleUserAnswer("Categories selected")} className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-sm">Continue</button>
              </div>
            ) : null}
          </div>
        </div>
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
