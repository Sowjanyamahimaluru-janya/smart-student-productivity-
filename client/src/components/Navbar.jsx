import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { 
  Bell, 
  User, 
  LogOut, 
  Menu, 
  X, 
  GraduationCap, 
  Settings,
  ChevronDown,
  CheckCircle2
} from 'lucide-react';

export const Navbar = ({ onToggleSidebar }) => {
  const { user, profile, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#E4DBFC] shadow-sm">
      <div className="px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        
        {/* Left: Mobile hamburger & Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-lg text-[#756B8A] hover:text-[#241B3D] hover:bg-[#F1EDFF] focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-6 h-6" />
          </button>

          <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#5133B8] via-[#6C4CE3] to-[#A78BFA] flex items-center justify-center text-white shadow-md shadow-[#6C4CE3]/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-base font-bold text-[#241B3D] leading-tight">Smart Student</h1>
              <p className="text-xs text-[#6C4CE3] font-semibold">Productivity & Attendance</p>
            </div>
          </Link>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          
          {user ? (
            <>
              {/* Notifications Bell */}
              <Link
                to="/notifications"
                className="relative p-2 text-[#756B8A] hover:text-[#6C4CE3] hover:bg-[#F1EDFF] rounded-2xl transition-colors"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex items-center justify-center w-5 h-5 text-[11px] font-bold text-white bg-rose-500 rounded-full animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              {/* User Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-2xl hover:bg-[#F1EDFF] transition-colors focus:outline-none"
                >
                  <div className="w-9 h-9 rounded-full bg-[#F1EDFF] text-[#6C4CE3] font-bold flex items-center justify-center border border-[#E4DBFC] text-sm">
                    {profile?.studentName ? profile.studentName.charAt(0).toUpperCase() : 'S'}
                  </div>
                  <div className="hidden md:block text-left text-xs">
                    <p className="font-semibold text-[#241B3D] leading-tight truncate max-w-[130px]">
                      {profile?.studentName || 'Student'}
                    </p>
                    <p className="text-[#756B8A] font-mono text-[10px]">
                      {profile?.rollNumber || 'Active'}
                    </p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-[#756B8A] hidden sm:block" />
                </button>

                {profileDropdownOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setProfileDropdownOpen(false)} 
                    />
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-elevated border border-[#E4DBFC] py-2 z-20 animate-in fade-in slide-in-from-top-2">
                      <div className="px-4 py-2 border-b border-[#F1EDFF]">
                        <p className="text-xs text-[#756B8A]">Signed in as</p>
                        <p className="text-sm font-bold text-[#241B3D] truncate">{profile?.studentName || 'Student'}</p>
                        <p className="text-xs text-[#756B8A] truncate">{profile?.email || user.email}</p>
                        {profile?.department && (
                          <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 bg-[#F1EDFF] text-[#6C4CE3] rounded-full">
                            {profile.department} • {profile.academicYear}
                          </span>
                        )}
                      </div>

                      <Link
                        to="/profile"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#241B3D] hover:bg-[#F8F6FF]"
                      >
                        <User className="w-4 h-4 text-[#756B8A]" />
                        Student Profile
                      </Link>

                      <Link
                        to="/reports"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#241B3D] hover:bg-[#F8F6FF]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#756B8A]" />
                        Download Reports
                      </Link>

                      <div className="border-t border-[#F1EDFF] my-1" />

                      <button
                        type="button"
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          handleLogout();
                        }}
                        className="flex items-center gap-2.5 w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="w-4 h-4 text-rose-500" />
                        Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-semibold text-[#241B3D] hover:text-[#6C4CE3] hover:bg-[#F1EDFF] rounded-xl transition-colors"
              >
                Log In
              </Link>
              <Link
                to="/signup"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-sm shadow-[#6C4CE3]/20 transition-all hover:scale-[1.02]"
              >
                Sign Up
              </Link>
            </div>
          )}

        </div>

      </div>
    </header>
  );
};
