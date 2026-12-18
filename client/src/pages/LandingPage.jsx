import React from 'react';
import { Link } from 'react-router-dom';
import { 
  GraduationCap, 
  CheckCircle2, 
  BarChart3, 
  Calendar, 
  Clock, 
  ArrowRight, 
  ShieldCheck, 
  Sparkles,
  TrendingUp,
  FileCheck,
  Award
} from 'lucide-react';

export const LandingPage = () => {
  return (
    <div className="min-h-screen bg-[#F8F6FF] text-[#241B3D] flex flex-col">
      
      {/* Top Navigation */}
      <nav className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E4DBFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#5133B8] to-[#A78BFA] flex items-center justify-center text-white shadow-md shadow-[#6C4CE3]/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-extrabold text-[#241B3D] text-lg">SmartStudent</span>
              <span className="hidden sm:inline-block ml-2 text-xs font-semibold px-2 py-0.5 bg-brand-50 text-[#5133B8] rounded-full border border-brand-100">
                Academic Assistant
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/about"
              className="text-sm font-medium text-[#756B8A] hover:text-[#6C4CE3] hidden sm:block px-3 py-1.5"
            >
              About
            </Link>
            <Link
              to="/login"
              className="text-sm font-semibold text-[#241B3D] hover:text-[#6C4CE3] px-4 py-2 rounded-xl hover:bg-[#F1EDFF] transition-colors"
            >
              Log In
            </Link>
            <Link
              to="/signup"
              className="text-sm font-semibold text-white bg-[#6C4CE3] hover:bg-[#5133B8] px-5 py-2 rounded-xl shadow-sm shadow-[#6C4CE3]/20 transition-all hover:scale-[1.02]"
            >
              Sign Up Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-28">
        <div className="absolute inset-0 bg-gradient-to-b from-[#F8F6FF] via-[#F8F6FF] to-white -z-10" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F1EDFF] text-[#5133B8] text-xs font-bold mb-6 border border-[#E4DBFC] shadow-sm animate-pulse-slow">
              <Sparkles className="w-4 h-4 text-[#6C4CE3]" />
              <span>Smart Student Productivity & Attendance Assistant</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#241B3D] tracking-tight leading-[1.15]">
              Track Attendance, Manage Tasks, <span className="bg-gradient-to-r from-[#6C4CE3] to-[#A78BFA] bg-clip-text text-transparent">Improve Productivity.</span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-[#756B8A] leading-relaxed max-w-2xl mx-auto">
              The centralized academic management platform built for college students. Monitor subject-wise attendance with 75% threshold alerts, conquer assignment deadlines, track Pomodoro study hours, and plan exams effortlessly.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl text-base font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] shadow-lg shadow-[#6C4CE3]/25 transition-all hover:-translate-y-0.5"
              >
                <span>Get Started Now</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-base font-bold text-[#241B3D] bg-white hover:bg-[#F1EDFF] border border-[#E4DBFC] shadow-soft transition-all"
              >
                Existing Student Login
              </Link>
            </div>

            {/* Quick trust metrics */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-[#756B8A] font-medium">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Attendance Predictor</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Pomodoro & Study Tracker</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>PDF Academic Reports</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Deadline & Exam Countdowns</span>
              </div>
            </div>
          </div>

          {/* Interactive Visual Dashboard Preview Card */}
          <div className="mt-14 max-w-5xl mx-auto rounded-3xl bg-white p-4 sm:p-6 shadow-elevated border border-[#E4DBFC] relative">
            <div className="flex items-center justify-between pb-4 border-b border-[#F1EDFF] mb-6">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-rose-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
                <span className="text-xs font-mono text-slate-400 ml-2">student-dashboard.preview</span>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Attendance 84% • On Track (≥ 75%)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Preview Stat 1 */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                <p className="text-xs font-semibold text-emerald-800">Attendance Overview</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-extrabold text-emerald-700">84.2%</span>
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">Good</span>
                </div>
                <p className="text-[11px] text-emerald-800 mt-2">
                  48 attended • 9 missed • Total 57 classes
                </p>
              </div>

              {/* Preview Stat 2 */}
              <div className="p-4 rounded-2xl bg-[#F8F6FF] border border-[#E4DBFC]">
                <p className="text-xs font-semibold text-[#5133B8]">Today's Study Tracker</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-extrabold text-[#6C4CE3]">2h 45m</span>
                  <span className="text-xs font-bold text-[#6C4CE3] bg-[#F1EDFF] px-2 py-0.5 rounded-full">3h Goal</span>
                </div>
                <p className="text-[11px] text-[#5133B8] mt-2">
                  91% goal reached • 4-day study streak 🔥
                </p>
              </div>

              {/* Preview Stat 3 */}
              <div className="p-4 rounded-2xl bg-brand-50/70 border border-[#E4DBFC]">
                <p className="text-xs font-semibold text-[#5133B8]">Next Upcoming Exam</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-extrabold text-[#5133B8]">Operating Systems</span>
                </div>
                <p className="text-[11px] text-[#5133B8] mt-2 font-bold flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#6C4CE3]" />
                  Countdown: 6 days left (Nov 30)
                </p>
              </div>
            </div>

            {/* Simulated Task Preview */}
            <div className="mt-4 p-4 rounded-2xl bg-[#F8F6FF] border border-[#E4DBFC] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                <span className="font-bold text-[#241B3D]">Database Normalization Assignment</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold">High Priority</span>
              </div>
              <span className="text-[#756B8A] font-medium">Due Tomorrow (11:59 PM)</span>
            </div>
          </div>

        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="py-16 bg-white border-y border-[#E4DBFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#241B3D]">
              Everything A College Student Needs
            </h2>
            <p className="text-[#756B8A] text-sm mt-2">
              Designed around student workflows, handwritten layout requirements, and academic regulations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <div className="p-6 rounded-2xl border border-[#E4DBFC] bg-[#F8F6FF]/60 hover:bg-white hover:shadow-card transition-all">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-base mb-1">Attendance Management</h3>
              <p className="text-xs text-[#756B8A] leading-relaxed">
                Log presence and absence subject by subject. Automatically computes percentages and warns if below the mandatory 75% threshold with future class predictions.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-[#E4DBFC] bg-[#F8F6FF]/60 hover:bg-white hover:shadow-card transition-all">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-base mb-1">Assignment Tracker</h3>
              <p className="text-xs text-[#756B8A] leading-relaxed">
                Organize assignments, quizzes, and lab reports by priority and deadline. Instant reminders when tasks are due tomorrow or overdue.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-[#E4DBFC] bg-[#F8F6FF]/60 hover:bg-white hover:shadow-card transition-all">
              <div className="w-12 h-12 rounded-xl bg-[#F1EDFF] text-[#5133B8] flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-base mb-1">Study Hours & Pomodoro</h3>
              <p className="text-xs text-[#756B8A] leading-relaxed">
                Built-in 25-minute Pomodoro timer, stopwatch, and manual logging. Visual progress indicators against daily study targets and consecutive study streaks.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-[#E4DBFC] bg-[#F8F6FF]/60 hover:bg-white hover:shadow-card transition-all">
              <div className="w-12 h-12 rounded-xl bg-[#F1EDFF] text-[#6C4CE3] flex items-center justify-center mb-4">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-base mb-1">Exam Planner & Revision</h3>
              <p className="text-xs text-[#756B8A] leading-relaxed">
                Schedule midterms and finals with real-time day countdowns. Manage important revision topics checklist and syllabus checklists.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-[#E4DBFC] bg-[#F8F6FF]/60 hover:bg-white hover:shadow-card transition-all">
              <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-base mb-1">Productivity Analytics</h3>
              <p className="text-xs text-[#756B8A] leading-relaxed">
                Calculates your combined academic productivity score based on attendance, task completion, and study consistency with visual trend charts.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-[#E4DBFC] bg-[#F8F6FF]/60 hover:bg-white hover:shadow-card transition-all">
              <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center mb-4">
                <FileCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#241B3D] text-base mb-1">Official PDF Reports</h3>
              <p className="text-xs text-[#756B8A] leading-relaxed">
                Export beautifully formatted Attendance and Productivity PDF reports with student roll number, subject tables, and performance assessment.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-[#241B3D] text-slate-400 py-10 px-4 sm:px-6 lg:px-8 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <GraduationCap className="w-5 h-5 text-brand-400" />
            <span>Smart Student Productivity & Attendance Assistant</span>
          </div>
          <p className="text-[#756B8A]">
            © {new Date().getFullYear()} Smart Student Assistant. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-slate-400">
            <Link to="/about" className="hover:text-white">About</Link>
            <Link to="/login" className="hover:text-white">Login</Link>
            <Link to="/signup" className="hover:text-white">Sign Up</Link>
          </div>
        </div>
      </footer>

    </div>
  );
};
