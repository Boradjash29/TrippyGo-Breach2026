import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  Plane, Train, BedDouble, Sparkles, MapPin, Calendar,
  IndianRupee, ArrowRight, Loader2, AlertCircle, Clock, Star, RefreshCw,
  Send, User, Check, ChevronRight, Paperclip, Mic
} from 'lucide-react';
import { setCurrentTrip } from '../store/tripSlice';
import { addToast } from '../store/uiSlice';
import API from '../services/api';

function Skeleton() {
  return <div className="h-16 bg-surface animate-pulse rounded-input" />;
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

  const welcomeSent = useRef(false);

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

    if (chatStep === 0 && messages.length === 0 && !isTyping) {
      welcomeSent.current = true;
      botSay("👋 Hi! I'm your TrippyGo AI Assistant. I'll help you curate the perfect journey using travel intelligence. Where would you like to go?");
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

      let anySuccess = false;
      let modelError = '';
      
      results.forEach(res => {
        if (res.status === 'fulfilled') {
          anySuccess = true;
          const { type, data } = res.value;
          if (type === 'activities') setActivities(data);
          if (type === 'hotels')     setHotels(data);
          if (type === 'flights')    setFlights(data);
          if (type === 'trains')     setTrains(data);
        } else {
          // Check for API authentication errors
          const detail = res.reason?.response?.data?.detail || '';
          if (detail.includes('401') || detail.includes('Authentication')) {
            modelError = 'AI Authentication Error (Invalid API Key). Check FastAPI environment.';
          }
        }
      });

      if (!anySuccess && (form.categories.activities || form.categories.hotels)) {
        setError(modelError || 'FastAPI model not reachable. Ensure uvicorn is running on port 8000.');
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
    s >= 80 ? 'text-primary' :
    s >= 60 ? 'text-accent' :
    s >= 40 ? 'text-secondary' : 'text-neutral-400';

  const suggestions = [
    { text: "Plan a 5-day trip to Tokyo", icon: <Plane size={18} /> },
    { text: "Find cafes in Paris", icon: <Send size={18} /> },
    { text: "Budget itinerary for Bali", icon: <Calendar size={18} /> },
    { text: "Weekend getaway in NYC", icon: <Sparkles size={18} /> }
  ];

  // ── STEP 1: Conversational Chat ───────────────────────────
  if (step === 1) return (
    <div className="w-full h-full flex flex-col bg-white overflow-hidden animate-in fade-in duration-1000">
      {/* Editorial Header - Only show if messages exist */}
      {messages.length > 0 && (
        <div className="px-8 md:px-20 pt-12 md:pt-16 pb-8 border-b border-divider">
          <div className="max-w-5xl mx-auto flex items-end justify-between">
            <div>
              <h1 className="text-4xl md:text-6xl font-black text-[#111111] tracking-tighter leading-none mb-2">
                AI Planner<span className="text-[#EAEAEC]">.</span>
              </h1>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[#8E8E93]">Intelligence Engine v2.0</p>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-h-0 relative">
        {/* Scrollable Chat Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 md:px-20 py-12 scrollbar-hide">
          <div className="max-w-4xl mx-auto w-full">
            {messages.length === 0 ? (
              /* Centered Landing Layout */
              <div className="flex flex-col items-center justify-center py-10 md:py-20 text-center animate-in zoom-in-95 duration-700">
                <div className="w-16 h-16 md:w-20 md:h-20 bg-[#F5F5F7] text-[#111111] flex items-center justify-center rounded-2xl mb-8 md:mb-12">
                  <Sparkles size={32} strokeWidth={1.5} />
                </div>
                <h1 className="text-4xl md:text-6xl font-black text-[#111111] tracking-tighter leading-tight mb-6">
                  Where to next, Traveler?
                </h1>
                <p className="max-w-lg text-[15px] md:text-[18px] font-medium text-[#8E8E93] leading-relaxed mb-12 md:mb-16">
                  I'm your AI travel planner. Ask me to plan a trip, find hidden gems, or check the weather anywhere in the world.
                </p>

                {/* Suggestions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl mb-12">
                  {suggestions.map((s, idx) => (
                    <button 
                      key={idx}
                      onClick={() => { setInputValue(s.text); handleUserAnswer(s.text); }}
                      className="flex items-center gap-4 p-5 bg-white border border-[#EAEAEC] hover:border-[#111111] transition-all group group-hover:shadow-subtle text-left"
                    >
                      <div className="w-10 h-10 flex items-center justify-center bg-[#F5F5F7] text-[#111111] group-hover:bg-[#111111] group-hover:text-white transition-colors duration-300">
                        {s.icon}
                      </div>
                      <span className="text-[15px] font-bold text-[#111111]">{s.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Chat Message Flow */
              <div className="space-y-12 md:space-y-20 pb-20">
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-4 duration-700`}>
                    <div className={`flex gap-6 md:gap-12 max-w-full md:max-w-[90%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                      <div className={`w-10 h-10 md:w-14 md:h-14 flex items-center justify-center shrink-0 ${m.role === 'user' ? 'bg-[#111111] text-white shadow-xl' : 'bg-white border border-[#EAEAEC] text-[#111111] shadow-sm'}`}>
                        {m.role === 'user' ? <User size={16} /> : <Sparkles size={16} strokeWidth={2.5} />}
                      </div>
                      <div className="flex flex-col gap-2 pt-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#8E8E93]">
                          {m.role === 'user' ? 'Explorer' : 'AI Assistant'}
                        </span>
                        <div className={`text-[18px] md:text-[24px] leading-[1.4] transition-all duration-300 ${m.role === 'user' ? 'text-[#111111] font-black italic tracking-tight' : 'text-[#111111] font-medium tracking-tight'}`}>
                          {m.content}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="flex justify-start pt-4">
                    <div className="flex gap-3 px-24">
                      <div className="w-2 h-2 bg-primary animate-pulse" />
                      <div className="w-2 h-2 bg-primary animate-pulse [animation-delay:0.2s]" />
                      <div className="w-2 h-2 bg-primary animate-pulse [animation-delay:0.4s]" />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Premium Platform Input Area */}
        <div className={`relative z-10 border-t border-divider bg-white px-8 md:px-20 py-10 transition-all duration-700 ${messages.length === 0 ? '-translate-y-0' : 'fixed bottom-0 left-0 right-0'}`}>
          <div className="max-w-4xl mx-auto">
            {chatStep === 1 || chatStep === 2 || chatStep === 6 ? (
              <div className="flex flex-col gap-6">
                <form 
                  className="relative flex items-center bg-[#F9F9F9] border border-[#EAEAEC] rounded-full px-6 py-2 group focus-within:border-[#111111] focus-within:bg-white transition-all duration-500 shadow-sm" 
                  onSubmit={(e) => { e.preventDefault(); handleUserAnswer(inputValue); }}
                >
                  <button type="button" className="p-3 text-[#8E8E93] hover:text-[#111111] transition-colors">
                    <Paperclip size={22} strokeWidth={1.5} />
                  </button>
                  <input 
                    autoFocus 
                    value={inputValue} 
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Where to next?"
                    className="flex-1 py-5 px-4 bg-transparent text-[18px] font-bold text-[#111111] outline-none placeholder:text-[#8E8E93] placeholder:italic" 
                  />
                  <div className="flex items-center gap-3">
                    <button type="button" className="p-3 text-[#8E8E93] hover:text-[#111111] transition-colors">
                      <Mic size={22} strokeWidth={1.5} />
                    </button>
                    <button 
                      type="submit" 
                      disabled={!inputValue.trim()} 
                      className={`ml-2 p-4 rounded-full transition-all duration-300 ${inputValue.trim() ? 'bg-[#111111] text-white' : 'bg-[#EEEEF2] text-[#8E8E93]'}`}
                    >
                      <Send size={20} strokeWidth={2.5} />
                    </button>
                  </div>
                </form>
                <p className="text-[10px] text-center text-[#8E8E93] font-black uppercase tracking-[0.3em] opacity-60">
                  TrippyGo AI can make mistakes. Verify important travel details.
                </p>
              </div>
            ) : chatStep === 3 ? (
              <div className="flex flex-col gap-10">
                <div className="grid grid-cols-2 gap-12">
                  <div className="border-b-2 border-divider pb-4">
                    <label className="label-small block mb-3 text-[#8E8E93]">Departure Date</label>
                    <input type="date" value={form.startDate} onChange={(e) => setForm(p=>({...p, startDate: e.target.value}))} className="w-full text-[18px] font-bold bg-transparent outline-none cursor-pointer text-[#111111]" />
                  </div>
                  <div className="border-b-2 border-divider pb-4">
                    <label className="label-small block mb-3 text-[#8E8E93]">Return Date</label>
                    <input type="date" value={form.endDate} onChange={(e) => setForm(p=>({...p, endDate: e.target.value}))} className="w-full text-[18px] font-bold bg-transparent outline-none cursor-pointer text-[#111111]" />
                  </div>
                </div>
                <button onClick={() => handleUserAnswer(`${form.startDate} to ${form.endDate}`)} className="bg-[#111111] text-white py-5 text-[14px] font-black uppercase tracking-[0.3em] transition-all hover:bg-black active:scale-[0.98]">Confirm Window</button>
              </div>
            ) : chatStep === 4 ? (
              <div className="grid grid-cols-3 gap-6">
                {['budget', 'moderate', 'luxury'].map(b => (
                  <button key={b} onClick={() => handleUserAnswer(b)} className="group relative overflow-hidden aspect-square flex flex-col items-center justify-center border-4 border-[#EAEAEC] hover:border-[#111111] transition-all bg-white">
                    <span className="text-[12px] font-black uppercase tracking-[0.3em] text-[#8E8E93] group-hover:text-[#111111] transition-colors">{b}</span>
                    <ChevronRight size={16} className="mt-2 text-[#EAEAEC] group-hover:text-[#111111] transition-colors" />
                  </button>
                ))}
              </div>
            ) : chatStep === 5 ? (
              <div className="space-y-10">
                 <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                   {Object.keys(form.categories).map(cat => (
                     <label key={cat} className="flex flex-col items-center justify-center aspect-square border-2 border-[#EAEAEC] cursor-pointer hover:border-[#111111] transition-all group relative bg-white">
                       <input type="checkbox" checked={form.categories[cat]} onChange={() => setForm(p=>({...p, categories:{...p.categories, [cat]: !p.categories[cat]}}))} className="hidden" />
                       <div className={`absolute top-4 right-4 w-6 h-6 border-2 ${form.categories[cat] ? 'bg-[#111111] border-[#111111] text-white' : 'border-[#EAEAEC] group-hover:border-[#111111]'} flex items-center justify-center transition-all`}>
                         {form.categories[cat] && <Check size={14} strokeWidth={3} />}
                       </div>
                       <span className="text-[11px] font-black text-[#111111] uppercase tracking-widest text-center px-2">{cat}</span>
                     </label>
                   ))}
                 </div>
                 <button onClick={() => handleUserAnswer("Categories selected")} className="w-full bg-[#111111] text-white py-5 text-[14px] font-black uppercase tracking-[0.3em] transition-all hover:bg-black">Finalize Extraction</button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );

  // ── STEP 3: Generating ────────────────────────────────────
  if (step === 3) return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
      <div className="w-16 h-16 bg-neutral-50 border border-divider rounded-input flex items-center justify-center mb-8">
        <Loader2 size={24} className="text-neutral-900 animate-spin" strokeWidth={1.5} />
      </div>
      <h2 className="text-[18px] font-medium text-neutral-900 mb-2">Analyzing Data</h2>
      <p className="text-neutral-500 text-[14px] max-w-sm leading-relaxed">
        Building your itinerary for {form.destination}...
      </p>
    </div>
  );

  // ── STEP 2: Preview ───────────────────────────────────────
  const daysCount = calculateDays();
  const pinnedCount = pinned.activities.length + pinned.hotels.length + pinned.flights.length + pinned.trains.length;

  return (
    <div className="max-w-4xl py-6">

      {/* Trip summary */}
      <div className="flex items-center justify-between mb-12">
        <div>
          <h1 className="text-[24px] font-medium text-neutral-900">
            {form.destination}
          </h1>
          <p className="text-[14px] text-neutral-500 mt-1">{daysCount} days · {form.budget} budget</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setStep(1)} className="btn-secondary">Edit</button>
          <button onClick={loadPreview} className="btn-secondary">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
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
          <div className="space-y-4">
            <h3 className="label-small">Activities</h3>
            {loading ? <div className="space-y-2">{[1,2,3,4].map(i=><Skeleton key={i}/>)}</div>
            : activities.length === 0 ? <p className="text-[13px] text-neutral-400 italic">No matches found.</p>
            : <div className="space-y-4">
                {activities.map((a, i) => {
                  const score = a.instaScore || Math.round((a.rating||0)*20);
                  const isP = isPinned('activities', a);
                  return (
                    <div key={i} className={`card-minimal p-4 cursor-pointer hover:border-neutral-900 ${isP ? 'border-neutral-900' : ''}`} onClick={() => togglePin('activities', a)}>
                      <div className="flex justify-between items-start">
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-neutral-900 truncate">{a.activity}</p>
                          <div className="flex items-center gap-3 mt-1.5">
                            <span className="text-[12px] text-neutral-500">₹{Number(a.price).toLocaleString('en-IN')}</span>
                            <span className="text-[12px] text-neutral-400">·</span>
                            <span className="text-[12px] text-neutral-500">{a.time_hr}h</span>
                          </div>
                        </div>
                        <span className={`text-[11px] font-medium ${scoreColor(score)}`}>{score}% Match</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            }
          </div>
        )}

        {/* Hotels */}
        {form.categories.hotels && (
          <div className="space-y-4">
            <h3 className="label-small">Hotels</h3>
            {loading ? <div className="space-y-2">{[1,2,3].map(i=><Skeleton key={i}/>)}</div>
            : hotels.length === 0 ? <p className="text-[13px] text-neutral-400 italic">No matches found.</p>
            : <div className="space-y-4">
                {hotels.map((h, i) => {
                  const isP = isPinned('hotels', h);
                  return (
                    <div key={i} className={`card-minimal p-4 cursor-pointer hover:border-neutral-900 ${isP ? 'border-neutral-900' : ''}`} onClick={() => togglePin('hotels', h)}>
                      <div className="flex justify-between items-start">
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-neutral-900 truncate">{h.hotel_name}</p>
                          <div className="flex items-center gap-1 mt-1.5">
                            {[...Array(5)].map((_,si)=><Star key={si} size={9} fill={si<Math.round(h.rating)?'#171717':'none'} stroke="#171717" strokeWidth={1.5} />)}
                          </div>
                        </div>
                        <div className="text-right">
                           <p className="text-[14px] font-medium text-neutral-900">₹{Number(h.price_per_night).toLocaleString('en-IN')}</p>
                           <p className="text-[10px] text-neutral-400">/ night</p>
                        </div>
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
          <div className="space-y-4">
            <h3 className="label-small">Flights</h3>
            {loading ? <div className="space-y-2">{[1,2,3].map(i=><Skeleton key={i}/>)}</div>
            : flights.length === 0 ? <p className="text-[13px] text-neutral-400 italic">No matches found.</p>
            : <div className="space-y-4">
                {flights.map((f, i) => {
                  const isP = isPinned('flights', f);
                  return (
                    <div key={i} className={`card-minimal p-4 cursor-pointer hover:border-neutral-900 ${isP ? 'border-neutral-900' : ''}`} onClick={() => togglePin('flights', f)}>
                      <div className="flex justify-between items-start">
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-neutral-900 truncate">{f.airline}</p>
                          <p className="text-[12px] text-neutral-500 mt-1">{f.flight_number} · {f.departure_cty} → {f.destination_city}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[14px] font-medium text-neutral-900">₹{Number(f.price).toLocaleString('en-IN')}</p>
                          <p className="text-[10px] text-neutral-400">{f.duration_hours}h</p>
                        </div>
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
          <div className="space-y-4">
            <h3 className="label-small">Trains</h3>
            {loading ? <div className="space-y-2">{[1,2,3].map(i=><Skeleton key={i}/>)}</div>
            : trains.length === 0 ? <p className="text-[13px] text-neutral-400 italic">No matches found.</p>
            : <div className="space-y-4">
                {trains.map((t, i) => {
                  const isP = isPinned('trains', t);
                  return (
                    <div key={i} className={`card-minimal p-4 cursor-pointer hover:border-neutral-900 ${isP ? 'border-neutral-900' : ''}`} onClick={() => togglePin('trains', t)}>
                      <div className="flex justify-between items-start">
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-neutral-900 truncate">{t.train_name}</p>
                          <p className="text-[12px] text-neutral-500 mt-1">#{t.train_no} · {t.departure_city} → {t.destination_city}</p>
                        </div>
                        <div className="text-right">
                           <p className="text-[14px] font-medium text-neutral-900">₹{Number(t.price).toLocaleString('en-IN')}</p>
                           <p className="text-[10px] text-neutral-400">{t.duration_hours}h</p>
                        </div>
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
      <div className="mt-12 pt-8 border-t border-divider">
        <button onClick={handleGenerate} className="btn-minimal w-full py-4 text-[15px]">
          Create Itinerary
        </button>
        <p className="text-[12px] text-center text-neutral-400 mt-4 leading-relaxed">
          The AI will generate a complete {daysCount}-day plan based on your selections.
        </p>
      </div>
    </div>
  );
}
