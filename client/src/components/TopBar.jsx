import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MoreHorizontal, Bell, Clock } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { markAsRead, markAllAsRead } from '../store/notificationSlice';

const TopBar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { notifications, unreadCount } = useSelector(state => state.notifications);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const getBreadcrumbs = () => {
    const path = location.pathname === '/' || location.pathname === '/plan' ? 'Planner' : location.pathname.substring(1);
    const formattedPath = path.charAt(0).toUpperCase() + path.slice(1);
    
    return (
      <div className="flex items-center text-[13px]">
        <span 
          className="text-primary/60 hover:text-primary cursor-pointer transition-colors"
          onClick={() => navigate('/plan')}
        >
          TrippyGo
        </span>
        {location.pathname !== '/' && location.pathname !== '/plan' && (
          <>
            <span className="text-secondary mx-2">/</span>
            <span className="text-primary font-semibold">{formattedPath}</span>
          </>
        )}
      </div>
    );
  };

  return (
    <header className="h-[72px] bg-white border-b border-divider flex items-center justify-between px-8 shrink-0 relative z-20">
      <div className="flex items-center gap-4">
        <h2 className="text-[14px] font-bold text-primary tracking-tight">Dashboard</h2>
      </div>

      {/* RIGHT: ACTIONS */}
      <div className="flex items-center gap-6">
        {/* Notifications */}
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative text-neutral-400 hover:text-primary transition-all p-2"
          >
            <Bell size={18} strokeWidth={2} />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-primary rounded-full ring-2 ring-white"></span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-divider rounded-card shadow-lg p-5 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[14px] font-semibold text-primary">Notifications</h3>
                <button 
                  onClick={() => dispatch(markAllAsRead())}
                  className="text-[11px] font-semibold text-accent hover:text-accent/80 uppercase tracking-wider"
                >
                  Clear all
                </button>
              </div>
              
              <div className="max-h-64 overflow-y-auto space-y-2 scrollbar-thin">
                {notifications.length > 0 ? (
                  notifications.map(n => (
                    <div 
                      key={n.id} 
                      onClick={() => dispatch(markAsRead(n.id))}
                      className={`p-3 rounded-lg transition-all cursor-pointer border-b border-divider-subtle last:border-0 ${!n.isRead ? 'bg-secondary/30 hover:bg-secondary/50' : 'hover:bg-surface'}`}
                    >
                      <p className={`text-[12px] leading-relaxed ${!n.isRead ? 'text-primary font-medium' : 'text-neutral-500'}`}>{n.message}</p>
                      <div className="flex items-center gap-1.5 mt-2 text-neutral-400">
                        <Clock size={10} />
                        <span className="text-[10px]">
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center">
                    <p className="text-[12px] text-neutral-400 italic">No new notifications</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <button className="p-2 text-neutral-400 hover:text-primary hover:bg-surface rounded-md transition-all">
          <MoreHorizontal size={16} strokeWidth={1.5} />
        </button>
      </div>
      {showNotifications && <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />}
    </header>

  );
};

export default TopBar;
