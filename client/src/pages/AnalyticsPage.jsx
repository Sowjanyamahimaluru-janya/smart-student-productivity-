import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { attendanceService } from '../services/attendanceService';
import { assignmentService } from '../services/assignmentService';
import { studyService } from '../services/studyService';
import { examService } from '../services/examService';
import { getLocalDateStr, getLocalTodayStart } from '../utils/dateUtils';
import { 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { 
  BarChart3, 
  TrendingUp, 
  Award, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  CalendarCheck, 
  Clock, 
  Zap,
  Target
} from 'lucide-react';

export const AnalyticsPage = () => {
  const { user, profile } = useAuth();
  const [attendanceList, setAttendanceList] = useState([]);
  const [assignmentsList, setAssignmentsList] = useState([]);
  const [studySessionsList, setStudySessionsList] = useState([]);
  const [examsList, setExamsList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setAttendanceList([]);
      setAssignmentsList([]);
      setStudySessionsList([]);
      setExamsList([]);
      setLoading(false);
      return;
    }
    setLoading(true);

    const unsubAtt = attendanceService.subscribeAttendance(user.uid, setAttendanceList);
    const unsubAss = assignmentService.subscribeAssignments(user.uid, setAssignmentsList);
    const unsubStu = studyService.subscribeSessions(user.uid, setStudySessionsList);
    const unsubExm = examService.subscribeExams(user.uid, setExamsList);

    setLoading(false);

    return () => {
      unsubAtt();
      unsubAss();
      unsubStu();
      unsubExm();
    };
  }, [user?.uid]);

  // 1. Attendance Metrics strictly from recorded Present + Absent sessions
  const attendanceStats = attendanceService.computeOverallStats(attendanceList);
  const totalClasses = attendanceStats.totalClasses;
  const attendedClasses = attendanceStats.attendedClasses;
  const overallAttendancePct = attendanceStats.hasRecords ? Math.round(attendanceStats.percentage) : 0;

  // Attendance Chart Data (Subject-wise)
  const attendanceChartData = attendanceList.map(s => {
    const st = attendanceService.computeSubjectStats(s);
    return {
      name: s.subjectCode || s.subjectName.substring(0, 10),
      fullName: s.subjectName,
      percentage: st.hasRecords ? st.percentage : 0,
      hasRecords: st.hasRecords,
      attended: st.attendedClasses,
      total: st.totalClasses,
      target: 75
    };
  });

  // 2. Study Hours Metrics
  const studyStats = studyService.calculateStats(studySessionsList, profile?.dailyGoalHours || 3);

  // Group study sessions over the last 7 days for daily graph (local calendar dates)
  const last7Days = [];
  const todayLocal = getLocalTodayStart();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(todayLocal);
    d.setDate(d.getDate() - i);
    const dateStr = getLocalDateStr(d);
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });

    const dayMinutes = studySessionsList
      .filter(s => (s.date || (s.createdAt ? getLocalDateStr(new Date(s.createdAt)) : '')) === dateStr)
      .reduce((acc, curr) => acc + (Number(curr.durationMinutes) || 0), 0);

    last7Days.push({
      day: dayLabel,
      date: dateStr,
      hours: Number((dayMinutes / 60).toFixed(1)),
      target: Math.max(1, Number(profile?.dailyGoalHours) || 3)
    });
  }

  // 3. Assignment Metrics
  const totalAssignments = assignmentsList.length;
  const completedAssignments = assignmentsList.filter(a => a.completed).length;
  const overdueAssignments = assignmentsList.filter(a => !a.completed && assignmentService.isOverdue(a.dueDate, a.completed)).length;
  const pendingAssignments = totalAssignments - completedAssignments - overdueAssignments;
  const assignmentCompletionPct = totalAssignments > 0 ? Math.round((completedAssignments / totalAssignments) * 100) : 0;

  const assignmentChartData = [
    { name: 'Completed', value: completedAssignments, color: '#10b981' },
    { name: 'Pending', value: Math.max(0, pendingAssignments), color: '#6C4CE3' },
    { name: 'Overdue', value: overdueAssignments, color: '#ef4444' }
  ].filter(d => d.value > 0);

  // 4. Overall Productivity Score Calculation (0 - 100)
  const attendanceScorePart = (overallAttendancePct / 100) * 35;
  const assignmentScorePart = (assignmentCompletionPct / 100) * 35;
  const safeGoalHours = Math.max(1, Number(profile?.dailyGoalHours) || 3);
  const targetWeeklyMinutes = safeGoalHours * 60 * 7;
  const studyScorePart = Math.min(1.0, (studyStats.weeklyMinutes / targetWeeklyMinutes)) * 30;
  
  const isBrandNew = totalClasses === 0 && totalAssignments === 0 && studySessionsList.length === 0;
  const productivityScore = isBrandNew ? 0 : Math.min(100, Math.round(attendanceScorePart + assignmentScorePart + studyScorePart));

  const getTierInfo = (score) => {
    if (score >= 85) return { label: 'Outstanding (Tier A+)', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    if (score >= 70) return { label: 'Good & Consistent (Tier B)', color: 'text-[#6C4CE3] bg-[#F1EDFF] border-[#E4DBFC]' };
    if (score > 0) return { label: 'Needs Attention (Tier C)', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    return { label: 'Getting Started', color: 'text-[#756B8A] bg-[#F1EDFF] border-[#E4DBFC]' };
  };

  const tier = getTierInfo(productivityScore);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#241B3D] tracking-tight flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3]">
            <BarChart3 className="w-7 h-7" />
          </div>
          Productivity & Academic Analytics
        </h1>
        <p className="text-xs sm:text-sm text-[#756B8A] mt-1">
          Dynamic visual telemetry on course attendance, study hours consistency, and assignment completion.
        </p>
      </div>

      {/* OVERALL PRODUCTIVITY SCORE HERO CARD with Purple Palette */}
      <div className="bg-gradient-to-br from-[#241B3D] via-[#35256A] to-[#241B3D] rounded-3xl p-6 sm:p-8 text-white shadow-elevated relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-bold border border-white/10 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#C7B6FB]" />
              <span>Multi-Factor Academic Score</span>
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold">Overall Productivity Score</h2>
            <p className="text-[#E4DBFC] text-xs sm:text-sm mt-1 max-w-xl">
              Weighted index combining attendance compliance (35%), assignment deadlines met (35%), and daily study goal attainment (30%).
            </p>

            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <span className={`text-xs font-bold px-3 py-1 rounded-full border ${tier.color}`}>
                {tier.label}
              </span>
              <span className="text-xs text-slate-300">
                Study Streak: <strong className="text-amber-400">{studyStats.streak} Days</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 self-center lg:self-auto bg-white/5 p-5 rounded-3xl border border-white/10 backdrop-blur-md">
            <div className="text-center">
              <span className="text-5xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#A78BFA] via-[#C7B6FB] to-white tracking-tight">
                {productivityScore}
              </span>
              <span className="text-xs text-[#E4DBFC] block font-bold uppercase mt-1">Out of 100</span>
            </div>
          </div>
        </div>

        {/* 3 Progress sub-meters */}
        <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="flex justify-between text-slate-300 font-semibold mb-1">
              <span>Attendance Component (35%)</span>
              <span className="text-emerald-400">{Math.round(attendanceScorePart)} / 35 pts</span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-emerald-400 h-full rounded-full transition-all duration-700" 
                style={{ width: `${overallAttendancePct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-slate-300 font-semibold mb-1">
              <span>Assignment Component (35%)</span>
              <span className="text-[#A78BFA]">{Math.round(assignmentScorePart)} / 35 pts</span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-[#A78BFA] h-full rounded-full transition-all duration-700" 
                style={{ width: `${assignmentCompletionPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-slate-300 font-semibold mb-1">
              <span>Study Consistency (30%)</span>
              <span className="text-amber-400">{Math.round(studyScorePart)} / 30 pts</span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-amber-400 h-full rounded-full transition-all duration-700" 
                style={{ width: `${Math.min(100, Math.round(((studyStats.weeklyMinutes / (targetWeeklyMinutes || 1)) * 100)))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3 CHARTS GRID                                                             */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* GRAPH 1: ATTENDANCE GRAPH (Subject-wise percentage) */}
        <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#241B3D] flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-[#6C4CE3]" />
                Graph 1: Subject-Wise Attendance %
              </h3>
              <p className="text-xs text-[#756B8A]">
                Red reference line indicates the required 75% college threshold.
              </p>
            </div>
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
              !attendanceStats.hasRecords
                ? 'bg-[#F1EDFF] text-[#6C4CE3]'
                : attendanceStats.isSafe ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}>
              {attendanceStats.hasRecords ? `Overall: ${attendanceStats.percentage}%` : 'No records yet'}
            </span>
          </div>

          <div className="h-64 w-full">
            {attendanceChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1EDFF" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#756B8A' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#756B8A' }} />
                  <Tooltip 
                    formatter={(val, name, item) => [
                      item.payload.hasRecords
                        ? `${val}% (${item.payload.attended}/${item.payload.total} recorded)`
                        : 'No attendance records yet',
                      'Attendance'
                    ]}
                    labelFormatter={(label, item) => item[0]?.payload?.fullName || label}
                  />
                  <ReferenceLine y={75} stroke="#ef4444" strokeDasharray="3 3" label={{ value: '75% Min', fill: '#ef4444', fontSize: 10 }} />
                  <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                    {attendanceChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={!entry.hasRecords ? '#C7B6FB' : entry.percentage >= 75 ? '#6C4CE3' : '#ef4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#756B8A]">
                No subjects added yet. Add courses in the Attendance tab to generate chart.
              </div>
            )}
          </div>
        </div>

        {/* GRAPH 2: STUDY HOURS GRAPH (Daily study hours over last 7 days) */}
        <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#241B3D] flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#6C4CE3]" />
                Graph 2: Daily Study Hours (Last 7 Days)
              </h3>
              <p className="text-xs text-[#756B8A]">
                Study hours logged vs your daily target of {profile?.dailyGoalHours || 3} hours.
              </p>
            </div>
            <span className="text-xs font-bold text-[#6C4CE3] bg-[#F1EDFF] px-2.5 py-0.5 rounded-full">
              Week: {studyStats.weeklyHours}h
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7Days} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1EDFF" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#756B8A' }} />
                <YAxis tick={{ fontSize: 11, fill: '#756B8A' }} />
                <Tooltip formatter={(val) => [`${val} hrs`, 'Study Time']} />
                <ReferenceLine y={profile?.dailyGoalHours || 3} stroke="#6C4CE3" strokeDasharray="3 3" label={{ value: 'Daily Goal', fill: '#6C4CE3', fontSize: 10 }} />
                <Bar dataKey="hours" fill="#A78BFA" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* GRAPH 3: ASSIGNMENT COMPLETION GRAPH (Pie / Donut) */}
        <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#241B3D] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Graph 3: Assignment Completion Breakdown
              </h3>
              <p className="text-xs text-[#756B8A]">
                Completed vs Pending vs Overdue deliverables.
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
              {assignmentCompletionPct}% Done
            </span>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            {totalAssignments > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={assignmentChartData}
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {assignmentChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val, name) => [`${val} tasks`, name]} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px', color: '#756B8A' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-xs text-[#756B8A]">
                No assignments recorded yet. Add tasks in Assignment Tracker.
              </div>
            )}
          </div>
        </div>

        {/* PERFORMANCE INSIGHTS */}
        <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#241B3D] flex items-center gap-2 mb-2">
              <Zap className="w-5 h-5 text-[#6C4CE3]" />
              Actionable Performance Insights
            </h3>
            <p className="text-xs text-[#756B8A] mb-4">
              Real-time recommendations generated from your actual academic logs.
            </p>

            <div className="space-y-3 text-xs">
              {attendanceStats.isBelowThreshold ? (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong>Attendance Shortage Risk:</strong> Overall attendance is {attendanceStats.percentage}%. Attend the next {attendanceStats.classesToReach75} consecutive class{attendanceStats.classesToReach75 === 1 ? '' : 'es'} to reach 75%.
                  </div>
                </div>
              ) : attendanceStats.hasRecords ? (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong>Attendance Safeguard:</strong> Excellent standing! Your {attendanceStats.percentage}% attendance is safely above the 75% college rule.
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-[#F1EDFF] border border-[#E4DBFC] rounded-2xl text-[#241B3D] flex items-start gap-2.5">
                  <CalendarCheck className="w-4 h-4 text-[#6C4CE3] flex-shrink-0 mt-0.5" />
                  <div>
                    <strong>No attendance records yet:</strong> Record Present or Absent sessions in Attendance Management to begin tracking benchmarks.
                  </div>
                </div>
              )}

              {overdueAssignments > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong>Overdue Tasks:</strong> You have {overdueAssignments} overdue assignment{overdueAssignments > 1 ? 's' : ''}. Clearing them will boost your score by ~15 points.
                  </div>
                </div>
              )}

              <div className="p-3 bg-[#F1EDFF] border border-[#E4DBFC] rounded-2xl text-[#241B3D] flex items-start gap-2.5">
                <Target className="w-4 h-4 text-[#6C4CE3] flex-shrink-0 mt-0.5" />
                <div>
                  <strong>Study Streak:</strong> You have logged {studyStats.todayHours}h study today with a {studyStats.streak}-day streak.
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#F1EDFF] text-[11px] text-[#756B8A] text-center">
            Calculations update automatically whenever user records are added or updated.
          </div>
        </div>

      </div>

    </div>
  );
};
