import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import ModalContainer from './ModalContainer';
import ToastContainer from './ToastContainer';

const AppLayout = () => {
  return (
    <div className="flex h-screen bg-background overflow-hidden font-sans">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* TopBar - Header inside main area */}
        <TopBar />

        {/* Page Content - Scrolls independently */}
        <main className="flex-1 overflow-y-auto bg-white">
          <div className="w-full h-full">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Overlays */}
      <ModalContainer />
      <ToastContainer />
    </div>
  );
};

export default AppLayout;
