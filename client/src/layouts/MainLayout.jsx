import React, { useState } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';

export const MainLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F6FF] flex flex-col text-[#241B3D]">
      <Navbar onToggleSidebar={() => setSidebarOpen(prev => !prev)} />
      
      <div className="flex flex-1">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        
        {/* Main Content Area */}
        <main className="flex-1 lg:pl-64 flex flex-col transition-all duration-300">
          <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {children}
          </div>

          {/* App Footer */}
          <footer className="border-t border-[#E4DBFC] bg-white py-4 px-6 text-center text-xs text-[#756B8A]">
            Smart Student Productivity & Attendance Assistant • Built for Academic Excellence
          </footer>
        </main>
      </div>
    </div>
  );
};
