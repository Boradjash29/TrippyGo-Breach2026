import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, ChevronRight, MoreVertical, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';

const BookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const res = await API.get('/trips'); // Trips act as booking containers
        setBookings(res.data);
      } catch (err) {
        console.error('Bookings error:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchBookings();
  }, []);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-primary tracking-tight">Your Journeys</h1>
        <p className="text-neutral-500 mt-1 font-medium">Manage your upcoming and past adventures</p>
      </div>
        <div className="flex items-center gap-3">
          <button className="p-2.5 bg-background border border-divider rounded-xl text-primary hover:bg-surface transition-all">
            <Filter size={18} />
          </button>
        </div>
      </div>

      <div className="bg-background border border-divider rounded-[24px] overflow-hidden shadow-subtle">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface/30 border-b border-divider">
              <th className="px-6 py-4 text-[10px] font-bold text-primary/40 uppercase tracking-widest">Trip / Destination</th>
              <th className="px-6 py-4 text-[10px] font-bold text-primary/40 uppercase tracking-widest">Date</th>
              <th className="px-6 py-4 text-[10px] font-bold text-primary/40 uppercase tracking-widest">Status</th>
              <th className="px-6 py-4 text-[10px] font-bold text-primary/40 uppercase tracking-widest">Budget</th>
              <th className="px-6 py-4 text-[10px] font-bold text-primary/40 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider/50">
            {bookings.map((booking) => (
              <tr 
                key={booking.id} 
                className="group hover:bg-surface/20 transition-all cursor-pointer"
                onClick={() => navigate(`/itinerary/${booking.id}`)}
              >
                <td className="px-6 py-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-surface rounded-xl flex items-center justify-center text-primary font-bold text-lg shadow-sm border border-divider">
                      {booking.flagEmoji || '🌍'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-primary">{booking.title}</p>
                      <div className="flex items-center gap-1 text-[11px] text-neutral-400 mt-0.5">
                        <MapPin size={10} />
                        <span>{booking.destination}</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex items-center gap-2 text-sm text-neutral-500 font-medium">
                    <Calendar size={14} className="text-secondary" />
                    <span>Jun 12, 2026</span>
                  </div>
                </td>
                <td className="px-6 py-5">
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider
                    ${booking.status === 'active' ? 'bg-primary/10 text-primary' : 'bg-surface text-neutral-600'}
                  `}>
                    {booking.status}
                  </span>
                </td>
                <td className="px-6 py-5">
                  <p className="text-sm font-bold text-primary">${booking.budget}</p>
                </td>
                <td className="px-6 py-5 text-right">
                   <button className="p-2 text-slate-400 hover:bg-white hover:text-slate-900 rounded-lg transition-all group-hover:shadow-sm group-hover:border group-hover:border-slate-100">
                    <MoreVertical size={16} />
                   </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {bookings.length === 0 && !isLoading && (
          <div className="py-20 text-center">
            <p className="text-neutral-400 text-sm font-medium">No bookings found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingsPage;
