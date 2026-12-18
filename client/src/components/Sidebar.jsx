import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  CalendarCheck, 
  ClipboardList, 
  Timer, 
  GraduationCap, 
  BarChart3, 
  FileText, 
  Bell, 
  UserCircle2, 
  Info,
  X,
  Sparkles
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';

export const Sidebar = ({ isOpen, onClose }) => {
  const { unreadCount } = useNotifications();

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Attendance', href: '/attendance', icon: CalendarCheck },
    { name: 'Assignments', href: '/assignments', icon: ClipboardList },
    { name: 'Study Tracker', href: '/study-tracker', icon: Timer },
    { name: 'Exam Planner', href: '/exam-planner', icon: GraduationCap },
    { name: 'Analytics', href: '/analytics', icon: BarChart3 },
    { name: 'Reports', href: '/reports', icon: FileText },
    { name: 'Notifications', href: '/notifications', icon: Bell, badge: unreadCount },
    { name: 'Profile', href: '/profile', icon: UserCircle2 },
    { name: 'About App', href: '/about', icon: Info },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#241B3D]/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white border-r border-[#E4DBFC] transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-[#F1EDFF]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#6C4CE3] flex items-center justify-center text-white font-bold shadow-md shadow-[#6C4CE3]/20">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="font-bold text-[#241B3D] text-lg tracking-tight">SmartStudent</span>
            </div>
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-[#756B8A] hover:text-[#241B3D] hover:bg-[#F1EDFF]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav Links */}
          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-1">
            <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#756B8A] uppercase">
              Main Menu
            </div>
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.href}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#F1EDFF] text-[#6C4CE3] font-bold shadow-sm'
                        : 'text-[#756B8A] hover:bg-[#F8F6FF] hover:text-[#241B3D]'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    <span>{item.name}</span>
                  </div>
                  {item.badge > 0 && (
                    <span className="px-2 py-0.5 text-xs font-bold text-white bg-rose-500 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>

          {/* Academic Rule footer */}
          <div className="p-4 m-4 bg-[#F8F6FF] rounded-2xl border border-[#E4DBFC] text-xs">
            <p className="font-bold text-[#6C4CE3] mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Academic Rule
            </p>
            <p className="text-[#756B8A] text-[11px] leading-relaxed">
              Maintain <span className="font-bold text-emerald-600">≥ 75% attendance</span> in every course to ensure exam eligibility.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};
