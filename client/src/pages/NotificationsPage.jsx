 import React from 'react';
import { useNotifications } from '../context/NotificationContext';
import { 
  Bell, 
  CalendarCheck, 
  ClipboardList, 
  GraduationCap, 
  Timer, 
  Check, 
  CheckCheck, 
  Trash2, 
  AlertTriangle,
  Clock,
  Sparkles
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';

export const NotificationsPage = () => {
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    markAllAsRead, 
    deleteNotification 
  } = useNotifications();

  const getIcon = (type) => {
    switch (type) {
      case 'attendance':
        return <CalendarCheck className="w-5 h-5 text-rose-600" />;
      case 'assignment':
        return <ClipboardList className="w-5 h-5 text-amber-600" />;
      case 'exam':
        return <GraduationCap className="w-5 h-5 text-[#6C4CE3]" />;
      case 'study':
        return <Timer className="w-5 h-5 text-[#6C4CE3]" />;
      default:
        return <Bell className="w-5 h-5 text-[#756B8A]" />;
    }
  };

  const getUrgencyBadge = (urgency) => {
    if (urgency === 'high') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (urgency === 'medium') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-[#F1EDFF] text-[#6C4CE3] border-[#E4DBFC]';
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-4xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#241B3D] tracking-tight flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3]">
              <Bell className="w-7 h-7" />
            </div>
            Notifications & Academic Alerts
          </h1>
          <p className="text-xs sm:text-sm text-[#756B8A] mt-1">
            Automated alerts for low attendance shortages (&lt;75%), upcoming deadlines, exam reminders, and study goals.
          </p>
        </div>

        {notifications.length > 0 && unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E4DBFC] bg-white hover:bg-[#F1EDFF] text-[#241B3D] font-bold text-xs shadow-soft transition-all"
          >
            <CheckCheck className="w-4 h-4 text-[#6C4CE3]" />
            <span>Mark All as Read ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* Notification Categories Legend */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-3.5 bg-white rounded-2xl border border-[#E4DBFC] flex items-center gap-2.5 shadow-soft">
          <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
            <CalendarCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-[#241B3D]">Attendance Alert</p>
            <p className="text-[10px] text-[#756B8A]">&lt; 75% shortage alert</p>
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-2xl border border-[#E4DBFC] flex items-center gap-2.5 shadow-soft">
          <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
            <ClipboardList className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-[#241B3D]">Assignment Reminder</p>
            <p className="text-[10px] text-[#756B8A]">Due tomorrow/overdue</p>
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-2xl border border-[#E4DBFC] flex items-center gap-2.5 shadow-soft">
          <div className="p-2 rounded-xl bg-[#F1EDFF] text-[#6C4CE3]">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-[#241B3D]">Exam Countdown</p>
            <p className="text-[10px] text-[#756B8A]">Within 5 days</p>
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-2xl border border-[#E4DBFC] flex items-center gap-2.5 shadow-soft">
          <div className="p-2 rounded-xl bg-[#F1EDFF] text-[#6C4CE3]">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-[#241B3D]">Daily Study Goal</p>
            <p className="text-[10px] text-[#756B8A]">Hours remaining</p>
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[#241B3D]">
            Alert History ({notifications.length})
          </h2>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F1EDFF] text-[#6C4CE3]">
            {unreadCount} unread
          </span>
        </div>

        {notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                  !item.read
                    ? 'bg-[#F8F6FF] border-[#C7B6FB] shadow-sm'
                    : 'bg-white border-[#E4DBFC] opacity-75'
                }`}
              >
                <div className="flex items-start gap-3 flex-1">
                  <div className={`p-2.5 rounded-2xl border mt-0.5 ${
                    item.type === 'attendance'
                      ? 'bg-rose-50 border-rose-200'
                      : item.type === 'assignment'
                        ? 'bg-amber-50 border-amber-200'
                        : item.type === 'exam'
                          ? 'bg-[#F1EDFF] border-[#E4DBFC]'
                          : 'bg-[#F1EDFF] border-[#E4DBFC]'
                  }`}>
                    {getIcon(item.type)}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-[#241B3D]">
                        {item.title}
                      </h4>
                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-[#6C4CE3] animate-pulse" />
                      )}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getUrgencyBadge(item.urgency)}`}>
                        {item.urgency || 'Normal'}
                      </span>
                    </div>

                    <p className="text-xs text-[#756B8A] mt-1 leading-relaxed">
                      {item.message}
                    </p>

                    <div className="flex items-center gap-3 mt-2 text-[11px] text-[#756B8A]">
                      <Clock className="w-3.5 h-3.5 text-[#A78BFA]" />
                      <span>
                        {item.createdAt 
                          ? new Date(item.createdAt).toLocaleString() 
                          : 'Recent'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-center">
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => markAsRead(item.id)}
                      className="p-1.5 text-[#756B8A] hover:text-[#6C4CE3] hover:bg-[#F1EDFF] rounded-lg transition-colors"
                      title="Mark as read"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteNotification(item.id)}
                    className="p-1.5 text-[#756B8A] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Bell}
            title="All notifications clear!"
            message="You have no pending alerts. New notifications are generated automatically when attendance falls below 75%, assignments near deadlines, or exams approach."
          />
        )}
      </div>

    </div>
  );
};
