import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { attendanceService } from '../services/attendanceService';
import { assignmentService } from '../services/assignmentService';
import { studyService } from '../services/studyService';
import { examService } from '../services/examService';
import { CircularProgress } from '../components/CircularProgress';
import { TaskCard } from '../components/TaskCard';
import { EmptyState } from '../components/EmptyState';
import { 
  CalendarCheck, 
  Timer, 
  GraduationCap, 
  ClipboardList, 
  FileText, 
  Clock, 
  ArrowRight, 
  Plus, 
  CheckCircle2, 
  Flame,
  AlertTriangle,
  Sparkles
} from 'lucide-react';

export const DashboardPage = () => {
  const { user, profile } = useAuth();
  const { syncStudentNotifications } = useNotifications();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [attendanceList, setAttendanceList] = useState([]);
  const [assignmentsList, setAssignmentsList] = useState([]);
  const [studySessionsList, setStudySessionsList] = useState([]);
  const [examsList, setExamsList] = useState([]);

  // Filter for Task Tracker
  const [taskFilter, setTaskFilter] = useState('all'); // 'all' | 'urgent' | 'pending' | 'due_soon'

  useEffect(() => {
    if (!user?.uid) {
      setAttendanceList([]);
      setAssignmentsList([]);
      setStudySessionsList([]);
      setExamsList([]);
      setLoading(false);
      return;
    }

    let unsubAttendance = () => {};
    let unsubAssignments = () => {};
    let unsubStudy = () => {};
    let unsubExams = () => {};

    const loadData = async () => {
      setLoading(true);
      try {
        unsubAttendance = attendanceService.subscribeAttendance(user.uid, (data) => {
          setAttendanceList(data);
        });

        unsubAssignments = assignmentService.subscribeAssignments(user.uid, (data) => {
          setAssignmentsList(data);
        });

        unsubStudy = studyService.subscribeSessions(user.uid, (data) => {
          setStudySessionsList(data);
        });

        unsubExams = examService.subscribeExams(user.uid, (data) => {
          setExamsList(data);
        });
      } catch (err) {
        console.error('Failed to subscribe to student data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();

    return () => {
      unsubAttendance();
      unsubAssignments();
      unsubStudy();
      unsubExams();
    };
  }, [user?.uid]);

  // Sync dynamic notifications whenever academic data updates (debounced per user)
  useEffect(() => {
    if (!user?.uid) return;
    const timer = setTimeout(() => {
      const studyStats = studyService.calculateStats(studySessionsList, profile?.dailyGoalHours || 3);
      syncStudentNotifications({
        attendanceList,
        assignmentsList,
        examsList,
        todayStudyMinutes: studyStats.todayMinutes,
        dailyGoalHours: profile?.dailyGoalHours || 3
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [user?.uid, attendanceList, assignmentsList, examsList, studySessionsList, profile?.dailyGoalHours]);

  // Calculate Attendance Overview strictly from recorded Present + Absent sessions
  const attendanceStats = attendanceService.computeOverallStats(attendanceList);
  const totalClasses = attendanceStats.totalClasses;
  const attendedClasses = attendanceStats.attendedClasses;
  const missedClasses = attendanceStats.missedClasses;
  const overallAttendancePct = attendanceStats.hasRecords ? attendanceStats.percentage : 0;
  const isAttendanceGood = attendanceStats.isSafe;

  // Calculate Study Tracker Stats
  const studyStats = studyService.calculateStats(studySessionsList, profile?.dailyGoalHours || 3);

  // Find Next Upcoming Examination
  const upcomingExams = [...examsList]
    .map(e => ({
      ...e,
      countdown: examService.getDaysRemaining(e.examDate)
    }))
    .filter(e => !e.countdown.isPast)
    .sort((a, b) => a.countdown.days - b.countdown.days);

  const nextExam = upcomingExams[0] || null;

  // Task & Deadline Tracker filtering
  const filteredTasks = assignmentsList.filter(task => {
    if (taskFilter === 'urgent') return !task.completed && task.priority === 'High';
    if (taskFilter === 'pending') return !task.completed;
    if (taskFilter === 'due_soon') {
      return !task.completed && (assignmentService.isDueTomorrowOrToday(task.dueDate) || assignmentService.isOverdue(task.dueDate, task.completed));
    }
    return true;
  });

  const handleToggleTaskStatus = async (taskId, currentStatus) => {
    try {
      await assignmentService.toggleStatus(taskId, currentStatus);
    } catch (err) {
      console.error('Failed to toggle task:', err);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Student Welcome Banner with Purple Palette */}
      <div className="bg-gradient-to-r from-[#5133B8] via-[#6C4CE3] to-[#7B59F0] rounded-3xl p-6 sm:p-8 text-white shadow-soft relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-white/5 transform skew-x-12 pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold backdrop-blur-sm mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#C7B6FB]" />
              <span>Welcome Back, {profile?.studentName?.split(' ')[0] || 'Student'}!</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Academic Dashboard
            </h1>
            <p className="text-[#E4DBFC] text-xs sm:text-sm mt-1 max-w-xl">
              {profile?.department || 'College Student'} • Roll No: {profile?.rollNumber || 'Active'} • {profile?.academicYear || 'Academic Year'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/attendance"
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs backdrop-blur-sm transition-all"
            >
              Mark Attendance
            </Link>
            <Link
              to="/study-tracker"
              className="px-4 py-2.5 rounded-xl bg-white text-[#6C4CE3] hover:bg-[#F8F6FF] font-bold text-xs shadow-md transition-all"
            >
              Start Study Timer
            </Link>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION A: QUICK STATISTICS CARDS (TOP SECTION)                           */}
      {/* ========================================================================= */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[#241B3D] flex items-center gap-2">
            Quick Statistics Overview
          </h2>
          <span className="text-xs text-[#756B8A] font-medium">Real-time calculations</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          
          {/* Card 1: Attendance Overview */}
          <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">Attendance Overview</p>
                <div className={`p-2.5 rounded-2xl border ${
                  totalClasses === 0
                    ? 'bg-[#F1EDFF] text-[#6C4CE3] border-[#E4DBFC]'
                    : isAttendanceGood 
                      ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                      : 'bg-rose-50 text-rose-600 border-rose-200'
                }`}>
                  <CalendarCheck className="w-5 h-5" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                <span className={`text-3xl sm:text-4xl font-extrabold ${
                  !attendanceStats.hasRecords
                    ? 'text-[#241B3D]' 
                    : isAttendanceGood ? 'text-emerald-600' : 'text-rose-600'
                }`}>
                  {attendanceStats.hasRecords ? `${overallAttendancePct}%` : '—'}
                </span>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  !attendanceStats.hasRecords
                    ? 'bg-[#F1EDFF] text-[#6C4CE3]'
                    : isAttendanceGood 
                      ? 'bg-emerald-100 text-emerald-800' 
                      : 'bg-rose-100 text-rose-800'
                }`}>
                  {!attendanceStats.hasRecords ? 'No records yet' : isAttendanceGood ? 'Safe (≥ 75%)' : 'Below 75%'}
                </span>
              </div>
              {attendanceStats.isBelowThreshold && (
                <p className="text-[11px] text-rose-600 font-semibold mt-2">
                  Attend {attendanceStats.classesToReach75} more consecutive class{attendanceStats.classesToReach75 === 1 ? '' : 'es'} to reach 75%.
                </p>
              )}
              {!attendanceStats.hasRecords && (
                <p className="text-[11px] text-[#756B8A] mt-2">
                  No attendance records yet. Only recorded Present/Absent sessions count.
                </p>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-2xl bg-[#F8F6FF] border border-[#E4DBFC]">
                  <span className="text-[#756B8A] block text-[10px] font-bold uppercase">Attended</span>
                  <span className="text-base font-bold text-emerald-700">{attendedClasses}</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-[#F8F6FF] border border-[#E4DBFC]">
                  <span className="text-[#756B8A] block text-[10px] font-bold uppercase">Missed</span>
                  <span className="text-base font-bold text-rose-700">{missedClasses}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#F1EDFF] flex items-center justify-between text-xs text-[#756B8A]">
              <span>Total Classes: <strong className="text-[#241B3D]">{totalClasses}</strong></span>
              <Link to="/attendance" className="text-[#6C4CE3] font-bold hover:underline flex items-center gap-1">
                View breakdown <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Card 2: Study Tracker */}
          <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">Study Tracker</p>
                <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3] border border-[#E4DBFC]">
                  <Timer className="w-5 h-5" />
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between">
                <div>
                  <span className="text-3xl font-extrabold text-[#241B3D] block">
                    {studyStats.todayHoursExact}h {studyStats.todayMinutesRemaining}m
                  </span>
                  <p className="text-xs text-[#756B8A] mt-0.5">
                    Today's study time
                  </p>
                  <div className="flex items-center gap-1.5 mt-2 text-xs font-bold text-amber-600">
                    <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
                    <span>{studyStats.streak}-Day Study Streak!</span>
                  </div>
                </div>

                <CircularProgress
                  value={studyStats.todayProgressPct}
                  size={84}
                  strokeWidth={8}
                  color="#6C4CE3"
                  label={`${studyStats.todayProgressPct}%`}
                  sublabel="of Goal"
                />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#F1EDFF] flex items-center justify-between text-xs text-[#756B8A]">
              <span>Goal: <strong className="text-[#241B3D]">{profile?.dailyGoalHours || 3} hours/day</strong></span>
              <Link to="/study-tracker" className="text-[#6C4CE3] font-bold hover:underline flex items-center gap-1">
                Open Timer <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Card 3: Upcoming Examinations */}
          <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">Upcoming Examinations</p>
                <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3] border border-[#E4DBFC]">
                  <GraduationCap className="w-5 h-5" />
                </div>
              </div>

              {nextExam ? (
                <div className="mt-3">
                  <span className="text-xl font-extrabold text-[#241B3D] block truncate" title={nextExam.subjectName}>
                    {nextExam.subjectName}
                  </span>
                  <p className="text-xs text-[#756B8A] mt-0.5">{nextExam.examType || 'Examination'}</p>

                  <div className="mt-3 p-3 bg-[#F8F6FF] rounded-2xl border border-[#E4DBFC] flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-[#756B8A] uppercase font-bold block">Exam Date</span>
                      <span className="text-xs font-bold text-[#241B3D]">{nextExam.examDate}</span>
                    </div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-xl ${
                      nextExam.countdown.days <= 3 
                        ? 'bg-rose-500 text-white animate-pulse' 
                        : 'bg-[#6C4CE3] text-white'
                    }`}>
                      {nextExam.countdown.text}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 text-center py-4 bg-[#F8F6FF] rounded-2xl border border-dashed border-[#E4DBFC] text-xs text-[#756B8A]">
                  No upcoming examinations scheduled.
                  <Link to="/exam-planner" className="block mt-1.5 text-[#6C4CE3] font-bold hover:underline">
                    + Schedule an exam
                  </Link>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-[#F1EDFF] flex items-center justify-between text-xs text-[#756B8A]">
              <span>Total Scheduled: <strong className="text-[#241B3D]">{upcomingExams.length}</strong></span>
              <Link to="/exam-planner" className="text-[#6C4CE3] font-bold hover:underline flex items-center gap-1">
                Full schedule <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION B: TASK AND DEADLINE TRACKER (MIDDLE SECTION)                      */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-base font-bold text-[#241B3D] flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#6C4CE3]" />
              Task and Deadline Tracker
            </h2>
            <p className="text-xs text-[#756B8A] mt-0.5">
              Assignments, imminent deliverables, pending quizzes, and lab preparation
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Quick Filter buttons */}
            <div className="inline-flex rounded-2xl p-1 bg-[#F1EDFF] text-xs">
              <button
                type="button"
                onClick={() => setTaskFilter('all')}
                className={`px-3 py-1 rounded-xl font-medium transition-all ${
                  taskFilter === 'all' ? 'bg-white text-[#241B3D] shadow-sm font-bold' : 'text-[#756B8A] hover:text-[#241B3D]'
                }`}
              >
                All ({assignmentsList.length})
              </button>
              <button
                type="button"
                onClick={() => setTaskFilter('urgent')}
                className={`px-3 py-1 rounded-xl font-medium transition-all ${
                  taskFilter === 'urgent' ? 'bg-white text-rose-600 shadow-sm font-bold' : 'text-[#756B8A] hover:text-rose-600'
                }`}
              >
                High Priority
              </button>
              <button
                type="button"
                onClick={() => setTaskFilter('due_soon')}
                className={`px-3 py-1 rounded-xl font-medium transition-all ${
                  taskFilter === 'due_soon' ? 'bg-white text-amber-600 shadow-sm font-bold' : 'text-[#756B8A] hover:text-amber-600'
                }`}
              >
                Due Soon / Overdue
              </button>
              <button
                type="button"
                onClick={() => setTaskFilter('pending')}
                className={`px-3 py-1 rounded-xl font-medium transition-all ${
                  taskFilter === 'pending' ? 'bg-white text-[#6C4CE3] shadow-sm font-bold' : 'text-[#756B8A] hover:text-[#6C4CE3]'
                }`}
              >
                Pending
              </button>
            </div>

            <Link
              to="/assignments"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs shadow-sm shadow-[#6C4CE3]/20 transition-all hover:scale-105"
            >
              <Plus className="w-4 h-4" />
              <span>Add Task</span>
            </Link>
          </div>
        </div>

        {/* Task List */}
        {filteredTasks.length > 0 ? (
          <div className="space-y-3">
            {filteredTasks.slice(0, 6).map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onToggleStatus={handleToggleTaskStatus}
              />
            ))}
            {filteredTasks.length > 6 && (
              <div className="text-center pt-2">
                <Link
                  to="/assignments"
                  className="text-xs font-bold text-[#6C4CE3] hover:text-[#5133B8] hover:underline"
                >
                  View all {filteredTasks.length} tasks in Assignment Tracker →
                </Link>
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            title="No tasks match the filter"
            message={
              assignmentsList.length === 0
                ? "You haven't added any assignments or deliverables yet. Start tracking deadlines now!"
                : "All caught up for this filter! Select 'All' to see completed assignments."
            }
            actionText={assignmentsList.length === 0 ? "Add First Assignment" : null}
            onAction={() => navigate('/assignments')}
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION C: QUICK ACTIONS (BOTTOM SECTION)                                 */}
      {/* ========================================================================= */}
      <div>
        <h2 className="text-base font-bold text-[#241B3D] mb-4">
          Quick Actions & Academic Modules
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          
          {/* Action 1: Attendance */}
          <Link
            to="/attendance"
            className="group p-5 rounded-3xl bg-white border border-[#E4DBFC] shadow-soft hover:shadow-card hover:border-[#6C4CE3] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-sm group-hover:text-[#6C4CE3] transition-colors">
                1. Attendance
              </h3>
              <p className="text-xs text-[#756B8A] mt-1">
                Detailed attendance logs & course-by-course breakdown.
              </p>
            </div>
            <span className="text-[11px] font-bold text-[#6C4CE3] mt-4 flex items-center gap-1">
              Open Logs <ArrowRight className="w-3 h-3" />
            </span>
          </Link>

          {/* Action 2: Assignments */}
          <Link
            to="/assignments"
            className="group p-5 rounded-3xl bg-white border border-[#E4DBFC] shadow-soft hover:shadow-card hover:border-[#6C4CE3] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <ClipboardList className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-sm group-hover:text-[#6C4CE3] transition-colors">
                2. Assignments
              </h3>
              <p className="text-xs text-[#756B8A] mt-1">
                Open, submitted, and completed assignments breakdown.
              </p>
            </div>
            <span className="text-[11px] font-bold text-[#6C4CE3] mt-4 flex items-center gap-1">
              Manage Tasks <ArrowRight className="w-3 h-3" />
            </span>
          </Link>

          {/* Action 3: Study Tracker */}
          <Link
            to="/study-tracker"
            className="group p-5 rounded-3xl bg-white border border-[#E4DBFC] shadow-soft hover:shadow-card hover:border-[#6C4CE3] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Timer className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-sm group-hover:text-[#6C4CE3] transition-colors">
                3. Study Tracker
              </h3>
              <p className="text-xs text-[#756B8A] mt-1">
                Study Pomodoro timer & manual session logging.
              </p>
            </div>
            <span className="text-[11px] font-bold text-[#6C4CE3] mt-4 flex items-center gap-1">
              Track Study <ArrowRight className="w-3 h-3" />
            </span>
          </Link>

          {/* Action 4: Exam Planner */}
          <Link
            to="/exam-planner"
            className="group p-5 rounded-3xl bg-white border border-[#E4DBFC] shadow-soft hover:shadow-card hover:border-[#6C4CE3] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-sm group-hover:text-[#6C4CE3] transition-colors">
                4. Exam Planner
              </h3>
              <p className="text-xs text-[#756B8A] mt-1">
                Calendar view & revision checklist of upcoming exams.
              </p>
            </div>
            <span className="text-[11px] font-bold text-[#6C4CE3] mt-4 flex items-center gap-1">
              Plan Revision <ArrowRight className="w-3 h-3" />
            </span>
          </Link>

          {/* Action 5: Reports */}
          <Link
            to="/reports"
            className="group p-5 rounded-3xl bg-white border border-[#E4DBFC] shadow-soft hover:shadow-card hover:border-[#6C4CE3] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-sm group-hover:text-[#6C4CE3] transition-colors">
                5. Reports
              </h3>
              <p className="text-xs text-[#756B8A] mt-1">
                Productivity & attendance downloadable PDF reports.
              </p>
            </div>
            <span className="text-[11px] font-bold text-[#6C4CE3] mt-4 flex items-center gap-1">
              Download PDF <ArrowRight className="w-3 h-3" />
            </span>
          </Link>

        </div>
      </div>

    </div>
  );
};
