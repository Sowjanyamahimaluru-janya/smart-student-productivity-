import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { attendanceService } from '../services/attendanceService';
import { assignmentService } from '../services/assignmentService';
import { studyService } from '../services/studyService';
import { examService } from '../services/examService';
import { pdfService } from '../services/pdfService';
import { 
  FileText, 
  Download, 
  Share2, 
  CalendarCheck, 
  Award, 
  Sparkles
} from 'lucide-react';

export const ReportsPage = () => {
  const { user, profile } = useAuth();
  const [attendanceList, setAttendanceList] = useState([]);
  const [assignmentsList, setAssignmentsList] = useState([]);
  const [studySessionsList, setStudySessionsList] = useState([]);
  const [examsList, setExamsList] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    const unsubAtt = attendanceService.subscribeAttendance(user.uid, setAttendanceList);
    const unsubAss = assignmentService.subscribeAssignments(user.uid, setAssignmentsList);
    const unsubStu = studyService.subscribeSessions(user.uid, setStudySessionsList);
    const unsubExm = examService.subscribeExams(user.uid, setExamsList);

    return () => {
      unsubAtt();
      unsubAss();
      unsubStu();
      unsubExm();
    };
  }, [user?.uid]);

  // Overall attendance calculation strictly from recorded Present + Absent sessions
  const attendanceStats = attendanceService.computeOverallStats(attendanceList);
  const totalClasses = attendanceStats.totalClasses;
  const attendedClasses = attendanceStats.attendedClasses;
  const missedClasses = attendanceStats.missedClasses;
  const overallPct = attendanceStats.hasRecords ? attendanceStats.percentage.toFixed(1) : 'N/A';

  // Overall productivity calculation
  const totalAssignments = assignmentsList.length;
  const completedAssignments = assignmentsList.filter(a => a.completed).length;
  const assignmentPct = totalAssignments > 0 ? Math.round((completedAssignments / totalAssignments) * 100) : 0;
  const studyStats = studyService.calculateStats(studySessionsList, profile?.dailyGoalHours || 3);
  
  const productivityScore = Math.min(100, Math.round(
    (attendanceStats.hasRecords ? (attendanceStats.percentage / 100) * 35 : 0) +
    (assignmentPct / 100) * 35 +
    Math.min(1.0, studyStats.weeklyMinutes / ((profile?.dailyGoalHours || 3) * 60 * 7)) * 30 || 0
  ));

  const handleDownloadAttendancePDF = () => {
    pdfService.generateAttendanceReport({
      student: profile || user,
      attendanceList
    });
  };

  const handleDownloadProductivityPDF = () => {
    pdfService.generateProductivityReport({
      student: profile || user,
      attendanceList,
      assignmentsList,
      studySessionsList,
      examsList,
      productivityScore
    });
  };

  const handleShareReport = async () => {
    const summaryText = `🎓 Academic Performance Summary for ${profile?.studentName || 'Student'} (${profile?.rollNumber || 'Active'}):\n` +
      `• Overall Attendance: ${attendanceStats.hasRecords ? `${overallPct}% (${attendedClasses}/${totalClasses} recorded)` : 'No attendance records yet'}\n` +
      `• Productivity Score: ${productivityScore}/100\n` +
      `• Completed Tasks: ${completedAssignments}/${totalAssignments}\n` +
      `• Total Study Logged: ${studyStats.weeklyHours} hrs this week\n` +
      `Generated via Smart Student Productivity & Attendance Assistant.`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Smart Student Academic Report',
          text: summaryText
        });
      } catch (err) {}
    } else {
      navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#241B3D] tracking-tight flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3]">
              <FileText className="w-7 h-7" />
            </div>
            Official Academic Reports
          </h1>
          <p className="text-xs sm:text-sm text-[#756B8A] mt-1">
            Generate and download publication-ready PDF reports with verified student credentials.
          </p>
        </div>

        <button
          type="button"
          onClick={handleShareReport}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E4DBFC] bg-white hover:bg-[#F1EDFF] text-[#241B3D] font-bold text-xs shadow-soft transition-all"
        >
          <Share2 className="w-4 h-4 text-[#6C4CE3]" />
          <span>{copied ? 'Summary Copied!' : 'Share Academic Summary'}</span>
        </button>
      </div>

      {/* Reports Grid (Attendance PDF & Productivity PDF) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* REPORT 1: ATTENDANCE REPORT PDF */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E4DBFC] shadow-soft flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3] flex items-center justify-center mb-4 shadow-sm">
              <CalendarCheck className="w-6 h-6" />
            </div>

            <h2 className="text-lg font-bold text-[#241B3D]">
              Official Attendance Report (PDF)
            </h2>
            <p className="text-xs text-[#756B8A] mt-1 leading-relaxed">
              Complete semester breakdown containing student roll number, subject-wise attendance percentages, faculty details, and 75% shortage compliance status.
            </p>

            <div className="mt-6 p-4 bg-[#F8F6FF] rounded-2xl border border-[#E4DBFC] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#756B8A]">Student Roll Number:</span>
                <strong className="text-[#241B3D] font-mono">{profile?.rollNumber || 'Active'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#756B8A]">Overall Attendance:</span>
                <strong className={!attendanceStats.hasRecords ? 'text-[#756B8A]' : attendanceStats.isSafe ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                  {attendanceStats.hasRecords ? `${overallPct}% (${attendanceStats.isSafe ? 'Safe' : 'Below 75%'})` : 'No attendance records yet'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#756B8A]">Courses Documented:</span>
                <strong className="text-[#241B3D]">{attendanceList.length} subjects</strong>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-[#F1EDFF] flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadAttendancePDF}
              className="w-full py-3 px-4 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs shadow-md shadow-[#6C4CE3]/20 transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
            >
              <Download className="w-4 h-4" />
              <span>Download Attendance PDF</span>
            </button>
          </div>
        </div>

        {/* REPORT 2: PRODUCTIVITY REPORT PDF */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E4DBFC] shadow-soft flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3] flex items-center justify-center mb-4 shadow-sm">
              <Award className="w-6 h-6" />
            </div>

            <h2 className="text-lg font-bold text-[#241B3D]">
              Productivity & Performance Report (PDF)
            </h2>
            <p className="text-xs text-[#756B8A] mt-1 leading-relaxed">
              Holistic academic report compiling total Pomodoro study hours, assignment completion rate, exam schedules, productivity score assessment, and performance insights.
            </p>

            <div className="mt-6 p-4 bg-[#F8F6FF] rounded-2xl border border-[#E4DBFC] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#756B8A]">Productivity Score:</span>
                <strong className="text-[#6C4CE3] font-bold">{productivityScore} / 100</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#756B8A]">Study Hours Logged:</span>
                <strong className="text-[#241B3D]">{studyStats.weeklyHours} hrs this week</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#756B8A]">Assignments Completed:</span>
                <strong className="text-[#241B3D]">{completedAssignments} of {totalAssignments} ({assignmentPct}%)</strong>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-[#F1EDFF] flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadProductivityPDF}
              className="w-full py-3 px-4 rounded-xl bg-[#241B3D] hover:bg-black text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
            >
              <Download className="w-4 h-4" />
              <span>Download Productivity PDF</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
