import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { studyService } from '../services/studyService';
import { getLocalDateStr } from '../utils/dateUtils';
import { useTimer } from '../hooks/useTimer';
import { CircularProgress } from '../components/CircularProgress';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { 
  Timer, 
  Play, 
  Pause, 
  RotateCcw, 
  Flame, 
  Calendar, 
  BookOpen, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  Award,
  Sparkles,
  BarChart3
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const StudyTrackerPage = () => {
  const { user, profile, updateProfile } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Manual Log Modal State
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualSubject, setManualSubject] = useState('');
  const [manualDuration, setManualDuration] = useState(45);
  const [manualDate, setManualDate] = useState(getLocalDateStr());
  const [manualNotes, setManualNotes] = useState('');

  // Daily Goal Settings Modal
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [dailyGoalHoursInput, setDailyGoalHoursInput] = useState(profile?.dailyGoalHours || 3);

  // Active Timer session info
  const [sessionSubject, setSessionSubject] = useState('');

  // Timer hook
  const handleTimerComplete = (completedMode) => {
    try {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    } catch (e) {}

    if (completedMode === 'pomodoro' && user?.uid) {
      // Save the completed 25 min pomodoro session under the authenticated user
      studyService.logSession(user.uid, {
        subject: sessionSubject || 'Pomodoro Focus Session',
        durationMinutes: 25,
        date: getLocalDateStr(),
        type: 'pomodoro',
        notes: 'Completed 25m Pomodoro block'
      }).catch((err) => console.error('Failed to auto-log pomodoro session:', err));
    }
  };

  const {
    mode,
    isActive,
    displayTime,
    secondsLeft,
    totalSessionSeconds,
    start,
    pause,
    reset,
    changeMode
  } = useTimer(25, handleTimerComplete);

  // Subscribe to study sessions
  useEffect(() => {
    if (!user?.uid) {
      setSessions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribe = studyService.subscribeSessions(user.uid, (data) => {
      // Newest first
      const sorted = [...data].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setSessions(sorted);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user?.uid]);

  const stats = studyService.calculateStats(sessions, profile?.dailyGoalHours || 3);

  // Save active timer session
  const handleSaveActiveSession = async () => {
    const minutes = Math.round(totalSessionSeconds / 60);
    if (minutes < 1) {
      alert('Session duration must be at least 1 minute to save.');
      return;
    }

    try {
      await studyService.logSession(user.uid, {
        subject: sessionSubject || 'Study Session',
        durationMinutes: minutes,
        date: getLocalDateStr(),
        type: mode,
        notes: `Logged from ${mode} timer`
      });
      reset();
      setSessionSubject('');
    } catch (err) {
      console.error('Failed to log session:', err);
    }
  };

  // Save manual session
  const handleSaveManualSession = async (e) => {
    e.preventDefault();
    if (!manualDuration || manualDuration <= 0) return;

    try {
      await studyService.logSession(user.uid, {
        subject: manualSubject || 'General Study',
        durationMinutes: Number(manualDuration),
        date: manualDate,
        type: 'manual',
        notes: manualNotes
      });
      setShowManualModal(false);
      setManualSubject('');
      setManualDuration(45);
      setManualNotes('');
    } catch (err) {
      console.error('Failed to save manual session:', err);
    }
  };

  const handleDeleteSession = async (sessionId) => {
    if (window.confirm('Are you sure you want to delete this study session?')) {
      try {
        await studyService.deleteSession(sessionId);
      } catch (err) {
        console.error('Failed to delete session:', err);
      }
    }
  };

  const handleUpdateDailyGoal = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ dailyGoalHours: Number(dailyGoalHoursInput) });
      setShowGoalModal(false);
    } catch (err) {
      console.error('Failed to update goal:', err);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#241B3D] tracking-tight flex items-center gap-2.5">
            <Timer className="w-8 h-8 text-[#6C4CE3]" />
            Study Tracker & Pomodoro
          </h1>
          <p className="text-xs sm:text-sm text-[#756B8A] mt-1">
            Build discipline with Pomodoro sessions, track study streaks, and conquer daily goals.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setDailyGoalHoursInput(profile?.dailyGoalHours || 3);
              setShowGoalModal(true);
            }}
            className="px-3.5 py-2.5 rounded-xl border border-[#E4DBFC] bg-white hover:bg-[#F8F6FF] text-[#241B3D] font-bold text-xs shadow-soft transition-all"
          >
            Daily Goal ({profile?.dailyGoalHours || 3}h)
          </button>
          <button
            type="button"
            onClick={() => setShowManualModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs shadow-md shadow-[#6C4CE3]/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Log Study Manually</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards (Today, Weekly, Monthly, Streak) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Today's Study Hours */}
        <div className="p-5 bg-white rounded-2xl border border-[#E4DBFC] shadow-soft flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">Today's Study</p>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-3xl font-extrabold text-[#241B3D]">{stats.todayHoursExact}h</span>
              <span className="text-lg font-bold text-[#756B8A]">{stats.todayMinutesRemaining}m</span>
            </div>
            <p className="text-[11px] text-[#756B8A] mt-1">
              Goal: {stats.dailyGoalHours}h ({stats.todayProgressPct}% completed)
            </p>
          </div>
          <CircularProgress
            value={stats.todayProgressPct}
            size={68}
            strokeWidth={7}
            color="#6366f1"
            label={`${stats.todayProgressPct}%`}
          />
        </div>

        {/* Weekly Study Hours */}
        <div className="p-5 bg-white rounded-2xl border border-[#E4DBFC] shadow-soft">
          <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">Weekly Study</p>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-[#6C4CE3]">{stats.weeklyHours}</span>
            <span className="text-sm font-bold text-[#756B8A]">hours</span>
          </div>
          <p className="text-[11px] text-[#756B8A] mt-1">This calendar week (Mon-Sun)</p>
        </div>

        {/* Monthly Study Hours */}
        <div className="p-5 bg-white rounded-2xl border border-[#E4DBFC] shadow-soft">
          <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">Monthly Study</p>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-emerald-600">{stats.monthlyHours}</span>
            <span className="text-sm font-bold text-[#756B8A]">hours</span>
          </div>
          <p className="text-[11px] text-[#756B8A] mt-1">Total for current month</p>
        </div>

        {/* Study Streak */}
        <div className="p-5 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200 shadow-soft">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-amber-800 uppercase tracking-wider">Study Streak</p>
            <Flame className="w-5 h-5 fill-amber-500 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-amber-600">{stats.streak}</span>
            <span className="text-sm font-bold text-amber-800">Days Consecutive</span>
          </div>
          <p className="text-[11px] text-amber-700 mt-1">
            {stats.streak > 0 ? "Keep the momentum going!" : "Log a session today to start your streak!"}
          </p>
        </div>

      </div>

      {/* Main Focus Timer Container */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E4DBFC] shadow-soft text-center max-w-2xl mx-auto">
        
        {/* Mode Selector */}
        <div className="inline-flex rounded-2xl p-1 bg-[#F1EDFF] text-xs font-bold text-[#756B8A] mb-8">
          <button
            type="button"
            onClick={() => changeMode('pomodoro')}
            className={`px-4 py-2 rounded-xl transition-all ${
              mode === 'pomodoro' ? 'bg-white text-[#5133B8] shadow-sm' : 'hover:text-[#241B3D]'
            }`}
          >
            Pomodoro (25m)
          </button>
          <button
            type="button"
            onClick={() => changeMode('short_break')}
            className={`px-4 py-2 rounded-xl transition-all ${
              mode === 'short_break' ? 'bg-white text-emerald-700 shadow-sm' : 'hover:text-[#241B3D]'
            }`}
          >
            Short Break (5m)
          </button>
          <button
            type="button"
            onClick={() => changeMode('long_break')}
            className={`px-4 py-2 rounded-xl transition-all ${
              mode === 'long_break' ? 'bg-white text-[#6C4CE3] shadow-sm font-bold' : 'hover:text-[#241B3D]'
            }`}
          >
            Long Break (15m)
          </button>
          <button
            type="button"
            onClick={() => changeMode('stopwatch')}
            className={`px-4 py-2 rounded-xl transition-all ${
              mode === 'stopwatch' ? 'bg-white text-amber-700 shadow-sm' : 'hover:text-[#241B3D]'
            }`}
          >
            Stopwatch
          </button>
        </div>

        {/* Subject input for active session */}
        <div className="max-w-xs mx-auto mb-6">
          <input
            type="text"
            placeholder="Focus Subject (e.g. Algorithms)"
            value={sessionSubject}
            onChange={(e) => setSessionSubject(e.target.value)}
            className="w-full text-center text-xs font-medium rounded-xl border border-[#E4DBFC] px-3 py-2 bg-[#F8F6FF] focus:bg-white focus:ring-2 focus:ring-[#6C4CE3]"
          />
        </div>

        {/* Large Digital Clock */}
        <div className="my-6">
          <div className="text-6xl sm:text-7xl font-mono font-extrabold text-[#241B3D] tracking-tight select-none">
            {displayTime}
          </div>
          <p className="text-xs text-[#756B8A] mt-2 font-medium">
            {isActive ? 'Session in progress...' : 'Timer paused'}
          </p>
        </div>

        {/* Controls: Start, Stop, Reset */}
        <div className="flex items-center justify-center gap-3 mt-8">
          {!isActive ? (
            <button
              type="button"
              onClick={start}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-extrabold text-sm shadow-lg shadow-[#6C4CE3]/20 transition-all hover:scale-105"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>Start Timer</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={pause}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm shadow-lg shadow-amber-500/25 transition-all hover:scale-105"
            >
              <Pause className="w-5 h-5 fill-white" />
              <span>Stop / Pause</span>
            </button>
          )}

          <button
            type="button"
            onClick={reset}
            className="p-3.5 rounded-2xl border border-[#E4DBFC] text-[#756B8A] hover:bg-[#F1EDFF] transition-colors"
            title="Reset timer"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          {totalSessionSeconds >= 60 && (
            <button
              type="button"
              onClick={handleSaveActiveSession}
              className="px-5 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save ({Math.round(totalSessionSeconds / 60)}m)</span>
            </button>
          )}
        </div>

      </div>

      {/* Study Session History Table */}
      <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-base font-bold text-[#241B3D]">
              Study Session History
            </h2>
            <p className="text-xs text-[#756B8A] mt-0.5">
              All logged Pomodoro and manual focus sessions.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#756B8A]">
            {sessions.length} Logged Session{sessions.length === 1 ? '' : 's'}
          </span>
        </div>

        {sessions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E4DBFC] text-[11px] font-bold text-[#756B8A] uppercase tracking-wider">
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-3">Duration</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Notes</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-[#241B3D]">
                {sessions.map(s => (
                  <tr key={s.id} className="hover:bg-[#F8F6FF] transition-colors">
                    <td className="py-3.5 px-4 font-bold text-[#241B3D]">
                      {s.subject}
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-[#6C4CE3]">
                      {s.durationMinutes} mins
                    </td>
                    <td className="py-3.5 px-3 text-[#756B8A] font-mono">
                      {s.date || (s.createdAt ? s.createdAt.split('T')[0] : '—')}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="capitalize text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F1EDFF] text-[#756B8A]">
                        {s.type || 'stopwatch'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-[#756B8A] max-w-xs truncate">
                      {s.notes || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteSession(s.id)}
                        className="p-1.5 text-[#756B8A] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete session"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No study sessions logged yet"
            message="Start the Pomodoro timer or manually log study hours to track your streak and progress."
            actionText="Log First Session"
            onAction={() => setShowManualModal(true)}
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: MANUAL STUDY SESSION LOGGING                                     */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showManualModal}
        onClose={() => setShowManualModal(false)}
        title="Log Study Session Manually"
      >
        <form onSubmit={handleSaveManualSession} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Subject / Topic Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Computer Networks Chapter 5"
              value={manualSubject}
              onChange={(e) => setManualSubject(e.target.value)}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Duration (Minutes) *
              </label>
              <input
                type="number"
                min="1"
                max="720"
                required
                value={manualDuration}
                onChange={(e) => setManualDuration(e.target.value)}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Date Studied *
              </label>
              <input
                type="date"
                required
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Session Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Solved 15 routing algorithm problems..."
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2 focus:ring-2 focus:ring-[#6C4CE3]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualModal(false)}
              className="px-4 py-2.5 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-sm"
            >
              Save Session
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 2: UPDATE DAILY GOAL                                                */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showGoalModal}
        onClose={() => setShowGoalModal(false)}
        title="Set Daily Study Goal"
      >
        <form onSubmit={handleUpdateDailyGoal} className="space-y-4">
          <p className="text-xs text-[#756B8A]">
            Set your daily study target in hours. Your circular progress ring and notifications will adjust to this goal.
          </p>

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Target Hours Per Day
            </label>
            <input
              type="number"
              min="1"
              max="16"
              required
              value={dailyGoalHoursInput}
              onChange={(e) => setDailyGoalHoursInput(e.target.value)}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowGoalModal(false)}
              className="px-4 py-2.5 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-sm"
            >
              Save Goal
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
};
