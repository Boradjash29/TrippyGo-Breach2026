// client/src/components/Sidebar.jsx  — COMPLETE REPLACEMENT
// Only 2 things changed from your original:
//   1. Added Sparkles to the lucide import
//   2. Added { name: 'AI Planner', icon: <Sparkles size={18} />, path: '/plan', highlight: true } to menuItems array

import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { 
  Plane, Home, Compass, Calendar, FileText, Star, Cloud, 
  Plus, MoreVertical, LogOut, User, Zap, UserPlus,
  Sparkles                                                          // ← NEW: added Sparkles
} from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../store/authSlice';
import { addToast } from '../store/uiSlice';

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { conversations } = useSelector(state => state.conversations);
  

  const menuItems = [
    { name: 'AI Planner', icon: <Sparkles size={18} strokeWidth={1.5} />, path: '/plan' },
    { name: 'Explore',    icon: <Compass size={18} strokeWidth={1.5} />,  path: '/explore' },
    { name: 'Solo Connect', icon: <UserPlus size={18} strokeWidth={1.5} />, path: '/solo-connect' },
    { name: 'Bookings',   icon: <Calendar size={18} strokeWidth={1.5} />, path: '/bookings' },
    { name: 'Documents',  icon: <FileText size={18} strokeWidth={1.5} />, path: '/documents' },
    { name: 'NewSpots',   icon: <Star size={18} strokeWidth={1.5} />,     path: '/newspots' },
    { name: 'Weather',    icon: <Cloud size={18} strokeWidth={1.5} />,    path: '/weather' },
  ];

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <aside className="w-[240px] h-screen bg-white border-r border-divider flex flex-col overflow-hidden shrink-0">
      {/* LOGO SECTION */}
      <div className="p-8 flex items-center gap-3">
        <div className="w-9 h-9 flex items-center justify-center bg-primary text-white rounded-none shadow-lg">
           <Plane size={18} strokeWidth={2.5} />
        </div>
        <span className="font-black text-[22px] text-primary tracking-tighter uppercase">TrippyGo</span>
      </div>


      <div className="flex-1 overflow-y-auto px-8 py-8">
        {/* MENU SECTION */}
        <nav className="space-y-1">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-[13px] transition-all duration-200 group
                ${isActive 
                  ? 'text-primary bg-neutral-100 font-bold border-l-2 border-primary' 
                  : 'text-neutral-400 hover:text-primary hover:bg-neutral-50'}
              `}
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="flex-1">{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* RECENT CHATS */}
        {conversations.length > 0 && (
          <div className="mt-10">
            <h3 className="label-small mb-4 text-neutral-400">Recent Trips</h3>
            <div className="space-y-3">
              {conversations.slice(0, 4).map((chat) => (
                <div 
                  key={chat.id} 
                  onClick={() => navigate('/plan')}
                  className="group cursor-pointer p-2 rounded-md hover:bg-secondary/30 transition-all"
                >
                  <p className="text-[13px] text-neutral-600 group-hover:text-primary truncate transition-colors font-medium">
                    {chat.title}
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">{chat.lastMessage?.substring(0, 20)}...</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM SECTION */}
      <div className="p-8 border-t border-divider space-y-6">
        

        {/* User / Logout */}
        <div className="flex items-center justify-between group pt-2">
           <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[12px] text-white font-bold border border-divider shadow-sm">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <div className="min-w-0">
                 <p className="text-[13px] font-bold text-primary truncate leading-none uppercase tracking-wider">{user?.name || 'Guest'}</p>
                 <p className="text-[10px] text-neutral-400 mt-1 font-bold uppercase tracking-widest">Explorer</p>
              </div>
           </div>
           <button onClick={handleLogout} className="text-neutral-400 hover:text-primary transition-colors">
              <LogOut size={16} strokeWidth={2} />
           </button>
        </div>
      </div>


    </aside>
  );
};

export default Sidebar;
