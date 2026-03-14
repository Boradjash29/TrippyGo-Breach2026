import React, { useState, useEffect } from 'react';
import { 
  Compass, 
  Bell, 
  Plane, 
  Heart, 
  MapPin, 
  Calendar, 
  Star, 
  Clock, 
  Plus, 
  X, 
  Check, 
  MessageSquare,
  Search,
  Filter,
  AlertCircle,
  UserPlus
} from 'lucide-react';

const SoloConnectPage = () => {
  const [activeTab, setActiveTab] = useState('explore');
  const [searchQuery, setSearchQuery] = useState('');
  const [styleFilter, setStyleFilter] = useState('All Styles');
  const [showPostForm, setShowPostForm] = useState(false);
  const [likedSet, setLikedSet] = useState(new Set());
  const [connectionStates, setConnectionStates] = useState({});
  const [toasts, setToasts] = useState([]);
  
  // Simulated Data
  const [travelers, setTravelers] = useState([
    {
      id: 'user-2',
      name: 'Ananya Sharma',
      initials: 'AS',
      destination: 'Bali, Indonesia',
      dateRange: 'Apr 5 – Apr 14, 2026',
      bio: 'Solo backpacker exploring Southeast Asia. Love sunsets, street food, and making new friends along the way!',
      interests: ['Photography', 'Food', 'Adventure'],
      travelStyle: 'Backpacker',
      color: 'blue',
      rating: 4.9,
      trips: 12,
      verified: true,
    },
    {
      id: 'user-3',
      name: 'Marcus Chen',
      initials: 'MC',
      destination: 'Tokyo, Japan',
      dateRange: 'Mar 22 – Apr 2, 2026',
      bio: 'Tech nomad hopping between cities. Looking for a coffee buddy to explore hidden cafés in Shibuya & Shinjuku.',
      interests: ['Coffee', 'Tech', 'Culture'],
      travelStyle: 'Digital Nomad',
      color: 'purple',
      rating: 4.7,
      trips: 8,
      verified: true,
    },
    {
      id: 'user-4',
      name: 'Elena Rodriguez',
      initials: 'ER',
      destination: 'Santorini, Greece',
      dateRange: 'May 1 – May 10, 2026',
      bio: 'Photographer chasing golden hour across the Mediterranean. Would love a travel partner for island hopping!',
      interests: ['Photography', 'Hiking', 'History'],
      travelStyle: 'Explorer',
      color: 'rose',
      rating: 5.0,
      trips: 15,
      verified: true,
    },
    {
      id: 'user-5',
      name: 'Raj Patel',
      initials: 'RP',
      destination: 'Kyoto, Japan',
      dateRange: 'Apr 18 – Apr 28, 2026',
      bio: 'Cultural explorer searching for hidden temples and authentic ramen. Tea ceremony enthusiast.',
      interests: ['Culture', 'History', 'Food'],
      travelStyle: 'Cultural',
      color: 'emerald',
      rating: 4.8,
      trips: 6,
      verified: false,
    },
    {
      id: 'user-6',
      name: 'Sofia Laurent',
      initials: 'SL',
      destination: 'Patagonia, Argentina',
      dateRange: 'Jun 1 – Jun 15, 2026',
      bio: 'Adventure seeker tackling the W Trek solo. Looking for a hiking partner for the Torres del Paine circuit!',
      interests: ['Hiking', 'Adventure', 'Nature'],
      travelStyle: 'Adventure Seeker',
      color: 'amber',
      rating: 4.6,
      trips: 9,
      verified: true,
    },
    {
      id: 'user-7',
      name: 'Liam O\'Brien',
      initials: 'LO',
      destination: 'Marrakech, Morocco',
      dateRange: 'May 20 – May 30, 2026',
      bio: 'Street photographer obsessed with color, light, and medinas. Traveling light with just a camera and a journal.',
      interests: ['Photography', 'Art', 'Culture'],
      travelStyle: 'Explorer',
      color: 'teal',
      rating: 4.9,
      trips: 11,
      verified: true,
    },
  ]);

  const [pendingReqs, setPendingReqs] = useState([
    { id: 'req-1', requester: { name: 'David Kim', email: 'david.kim@email.com' } },
    { id: 'req-2', requester: { name: 'Priya Nair', email: 'priya.nair@email.com' } },
  ]);

  // Toast Functionality
  const addToast = (type, message) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  // Actions
  const handleConnect = (id) => {
    setConnectionStates(prev => ({ ...prev, [id]: 'sent_pending' }));
    addToast('success', 'Connection request sent!');
  };

  const handleRespond = (id, decision) => {
    setConnectionStates(prev => ({ 
      ...prev, 
      [id]: decision === 'accepted' ? 'accepted' : 'none' 
    }));
    addToast('success', decision === 'accepted' ? 'Connection accepted!' : 'Request declined.');
  };

  const respondReq = (reqId, decision) => {
    setPendingReqs(prev => prev.filter(r => r.id !== reqId));
    addToast('success', decision === 'accepted' ? 'Connection accepted!' : 'Request declined.');
  };

  const toggleLike = (id) => {
    setLikedSet(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const publishTrip = (e) => {
    e.preventDefault();
    const dest = e.target.dest.value;
    const dates = e.target.dates.value;
    if (!dest || !dates) {
      addToast('error', 'Please fill in all fields');
      return;
    }
    addToast('success', 'Trip published successfully!');
    setShowPostForm(false);
  };

  // Filtering
  const filteredTravelers = travelers.filter(t => {
    const matchesSearch = !searchQuery || 
      t.destination.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.interests.some(i => i.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStyle = styleFilter === 'All Styles' || t.travelStyle === styleFilter;
    return matchesSearch && matchesStyle;
  });

  return (
    <div className="flex-1 overflow-y-auto bg-white selection:bg-primary/10">
      {/* MINIMAL HERO SECTION */}
      <div className="bg-white px-8 py-20 border-b border-divider">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-divider bg-surface px-4 py-2">
            <Compass size={14} className="text-primary" />
            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-500">Solo Travel Network</span>
          </div>
          
          <h1 className="mb-6 text-6xl font-black tracking-tight text-primary leading-[0.95]">
            Discover the Best<br />
            <span className="text-neutral-400">Lovely Places.</span>
          </h1>
          
          <p className="mb-12 max-w-lg text-[15px] font-medium leading-relaxed text-neutral-500">
            Traveling solo shouldn't mean traveling alone. Connect with a community of explorers heading to the same horizon.
          </p>

          {/* TAB BAR - Editorial Style */}
          <div className="flex items-center gap-8 border-b border-divider">
            <button 
              onClick={() => setActiveTab('explore')}
              className={`pb-4 text-[13px] font-bold uppercase tracking-widest transition-all relative ${
                activeTab === 'explore' ? 'text-primary' : 'text-neutral-400 hover:text-primary'
              }`}
            >
              Explore
              {activeTab === 'explore' && <div className="absolute bottom-[-1px] left-0 w-full h-[2px] bg-primary animate-in fade-in duration-300" />}
            </button>
            <button 
              onClick={() => setActiveTab('requests')}
              className={`relative pb-4 text-[13px] font-bold uppercase tracking-widest transition-all ${
                activeTab === 'requests' ? 'text-primary' : 'text-neutral-400 hover:text-primary'
              }`}
            >
              Requests
              {pendingReqs.length > 0 && (
                <span className="ml-2 inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] text-white">
                  {pendingReqs.length}
                </span>
              )}
              {activeTab === 'requests' && <div className="absolute bottom-[-1px] left-0 w-full h-[2px] bg-primary animate-in fade-in duration-300" />}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-8 py-12">
        {activeTab === 'explore' ? (
          <div className="animate-in fade-in duration-700">
            {/* SEARCH & FILTERS - Integrated */}
            <div className="mb-12 flex flex-wrap items-center justify-between gap-6">
              <div className="flex min-w-[300px] flex-1 items-center gap-4 py-2 border-b-2 border-divider focus-within:border-primary transition-all">
                <Search size={20} className="text-neutral-300" />
                <input 
                  type="text" 
                  placeholder="Search destination or interest..."
                  className="w-full bg-transparent text-[16px] font-medium outline-none placeholder:text-neutral-300"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Style:</span>
                  <select 
                    className="bg-transparent text-[13px] font-bold text-primary outline-none cursor-pointer"
                    value={styleFilter}
                    onChange={(e) => setStyleFilter(e.target.value)}
                  >
                    <option>All Styles</option>
                    <option>Backpacker</option>
                    <option>Digital Nomad</option>
                    <option>Explorer</option>
                    <option>Adventure Seeker</option>
                    <option>Cultural</option>
                    <option>Luxury</option>
                  </select>
                </div>

                <button 
                  onClick={() => setShowPostForm(!showPostForm)}
                  className="btn-minimal px-8"
                >
                  <Plus size={18} />
                  Post Trip
                </button>
              </div>
            </div>

            {/* POST FORM */}
            {showPostForm && (
              <div className="mb-10 animate-in fade-in slide-in-from-top-4 duration-300">
                <div className="rounded-3xl border border-divider bg-white p-8 shadow-subtle">
                  <div className="mb-8 flex items-center gap-4">
                    <div className="rounded-2xl bg-secondary p-3 text-accent">
                      <Plane size={24} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-primary">Post Your Solo Trip</h3>
                      <p className="text-sm text-neutral-400">Let other solo travelers find and connect with you</p>
                    </div>
                  </div>

                  <form onSubmit={publishTrip} className="space-y-6">
                    <div className="grid gap-6 sm:grid-cols-2">
                      <div className="space-y-2">
                        <label className="label-small ml-1">Destination</label>
                        <input name="dest" type="text" placeholder="e.g. Paris, France" className="input-minimal" />
                      </div>
                      <div className="space-y-2">
                        <label className="label-small ml-1">Travel Dates</label>
                        <input name="dates" type="text" placeholder="e.g. Apr 10 – Apr 20, 2026" className="input-minimal" />
                      </div>
                    </div>
                    <div className="flex justify-end gap-3">
                      <button 
                        type="button"
                        onClick={() => setShowPostForm(false)}
                        className="rounded-xl px-6 py-2.5 text-sm font-bold text-neutral-400 hover:text-neutral-600"
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn-minimal px-8">Publish Trip</button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* GRID */}
            {filteredTravelers.length > 0 ? (
              <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
                {filteredTravelers.map((t, idx) => (
                  <div 
                    key={t.id} 
                    className="group relative overflow-hidden rounded-[2px] border-b border-divider bg-white pb-8 transition-all duration-500 animate-in fade-in"
                    style={{ animationDelay: `${idx * 80}ms` }}
                  >
                    <div className="mb-8 flex items-start justify-between">
                      <div className="flex gap-4">
                        <div className="flex h-12 w-12 items-center justify-center bg-neutral-100 font-black text-primary text-sm grayscale transition-all group-hover:grayscale-0 group-hover:bg-accent group-hover:text-white">
                          {t.initials}
                        </div>
                        <div>
                          <h4 className="flex items-center gap-1 font-bold text-[15px] text-primary tracking-tight">
                            {t.name}
                            {t.verified && <Check size={12} className="text-neutral-400" strokeWidth={3} />}
                          </h4>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-300 group-hover:text-accent transition-colors">
                            {t.travelStyle}
                          </span>
                        </div>
                      </div>
                      <button 
                        onClick={() => toggleLike(t.id)}
                        className={`transition-all ${
                          likedSet.has(t.id) ? 'text-primary' : 'text-neutral-200 hover:text-primary'
                        }`}
                      >
                        <Heart size={18} fill={likedSet.has(t.id) ? "currentColor" : "none"} />
                      </button>
                    </div>

                    <div className="mb-6 space-y-2">
                       <div className="flex items-center gap-2">
                          <MapPin size={12} className="text-primary" />
                          <span className="text-[14px] font-bold text-primary">{t.destination}</span>
                       </div>
                       <div className="flex items-center gap-2 text-neutral-400">
                          <Calendar size={12} />
                          <span className="text-[11px] font-medium tracking-tight">{t.dateRange}</span>
                       </div>
                    </div>

                    <p className="mb-8 line-clamp-2 text-[13.5px] font-medium leading-[1.6] text-neutral-500">
                      {t.bio}
                    </p>

                    <div className="mb-8 flex flex-wrap gap-2">
                      {t.interests.slice(0, 3).map(interest => (
                        <span key={interest} className="text-[10px] font-bold uppercase tracking-widest text-neutral-300">
                          #{interest}
                        </span>
                      ))}
                    </div>

                    <div className="space-y-3">
                      {renderActionButtons(t.id)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center">
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-accent">
                  <Search size={32} />
                </div>
                <h3 className="text-xl font-bold text-primary">No Travelers Found</h3>
                <p className="mb-8 text-neutral-400">Try adjusting your search or filters</p>
                <button 
                  onClick={() => { setSearchQuery(''); setStyleFilter('All Styles'); }}
                  className="btn-minimal px-8"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mx-auto mt-12 max-w-2xl">
              <div className="mb-10 flex items-center gap-6">
                <div className="rounded-3xl bg-amber-100 p-5 text-amber-600">
                  <Bell size={32} strokeWidth={2.5} />
                </div>
                <div>
                  <h2 className="text-3xl font-extrabold tracking-tight text-primary">Incoming Connections</h2>
                  <p className="text-neutral-400">Approve requests to start planning together</p>
                </div>
              </div>

              {pendingReqs.length > 0 ? (
                <div className="space-y-4">
                  {pendingReqs.map(req => (
                    <div 
                      key={req.id} 
                      className="group flex items-center justify-between gap-4 rounded-3xl border border-divider bg-white p-6 transition-all hover:border-accent hover:shadow-subtle animate-in slide-in-from-right-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-primary font-bold text-white shadow-lg">
                          {req.requester.name.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-bold text-primary">{req.requester.name}</h4>
                          <span className="text-xs font-medium text-neutral-400">{req.requester.email}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => respondReq(req.id, 'rejected')}
                          className="flex h-12 w-12 items-center justify-center rounded-2xl border border-divider text-neutral-300 transition-all hover:bg-red-50 hover:text-red-500 hover:border-red-100"
                        >
                          <X size={20} />
                        </button>
                        <button 
                          onClick={() => respondReq(req.id, 'accepted')}
                          className="btn-minimal px-6"
                        >
                          Accept
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-3xl border-2 border-dashed border-divider bg-white py-20 text-center">
                  <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-surface text-neutral-200">
                    <UserPlus size={40} />
                  </div>
                  <h4 className="text-lg font-bold text-primary">No pending requests</h4>
                  <p className="text-sm text-neutral-400">When someone wants to connect, you'll see them here</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* TOASTS */}
      <div className="fixed right-6 top-6 z-[100] flex flex-col gap-3">
        {toasts.map(toast => (
          <div 
            key={toast.id}
            className={`flex items-center gap-3 rounded-2xl border p-4 shadow-lg animate-in slide-in-from-right-full duration-300 ${
              toast.type === 'success' 
                ? 'bg-white border-accent/20 text-primary' 
                : 'bg-red-50 border-red-100 text-red-600'
            }`}
          >
            {toast.type === 'success' ? (
              <div className="rounded-lg bg-accent/10 p-1.5 text-accent">
                <Check size={18} strokeWidth={3} />
              </div>
            ) : (
              <div className="rounded-lg bg-red-100 p-1.5 text-red-600">
                <AlertCircle size={18} />
              </div>
            )}
            <span className="text-[13px] font-bold">{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );

  function renderActionButtons(id) {
    const state = connectionStates[id] || 'none';
    
    if (state === 'none') {
      return (
        <button 
          onClick={() => handleConnect(id)}
          className="flex w-full items-center justify-center gap-2 bg-primary py-3 text-[12px] font-bold uppercase tracking-widest text-white transition-all hover:bg-neutral-800"
        >
          Connect
        </button>
      );
    }
    
    if (state === 'sent_pending') {
      return (
        <div className="flex w-full items-center justify-center gap-2 border border-divider py-3 text-[12px] font-bold uppercase tracking-widest text-neutral-300 cursor-default">
          Sent
        </div>
      );
    }
    
    if (state === 'accepted') {
      return (
        <button 
          onClick={() => addToast('success', 'Opening chat...')}
          className="flex w-full items-center justify-center gap-2 bg-neutral-100 py-3 text-[12px] font-bold uppercase tracking-widest text-primary transition-all hover:bg-neutral-200"
        >
          <MessageSquare size={14} />
          Message
        </button>
      );
    }
    
    return null;
  }
};

export default SoloConnectPage;
