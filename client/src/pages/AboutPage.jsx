import React from 'react';
import { GraduationCap, CheckCircle2, ShieldCheck, Heart, Sparkles, Code2, Database } from 'lucide-react';

export const AboutPage = () => {
  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-4xl mx-auto">
      
      {/* Title */}
      <div className="text-center sm:text-left">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-100 text-brand-800 text-xs font-bold mb-3 border border-brand-200">
          <Sparkles className="w-3.5 h-3.5 text-[#6C4CE3]" />
          <span>About This Application</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#241B3D] tracking-tight">
          Smart Student Productivity & Attendance Assistant
        </h1>
      </div>

      {/* Official Description Card (Requirement 15) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E4DBFC] shadow-soft space-y-4">
        <p className="text-sm sm:text-base text-[#241B3D] leading-relaxed font-medium">
          "Smart Student Productivity & Attendance Assistant is an intelligent academic management platform designed to help students improve their productivity and manage their academic responsibilities efficiently.
        </p>
        <p className="text-sm sm:text-base text-[#241B3D] leading-relaxed font-medium">
          The platform provides attendance tracking, assignment management, study scheduling, examination planning, and productivity analytics in one centralized application.
        </p>
        <p className="text-sm sm:text-base text-[#241B3D] leading-relaxed font-medium">
          By providing useful insights, reminders, and performance tracking, the application helps students stay organized, manage their time effectively, and improve their academic performance."
        </p>
      </div>

      {/* Architectural Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 bg-white rounded-2xl border border-[#E4DBFC] shadow-soft">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-[#241B3D] text-sm mb-1">75% Attendance Safeguard</h3>
          <p className="text-xs text-[#756B8A]">
            Real-time calculation of shortage thresholds with predictive simulation of future class presence and absences.
          </p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-[#E4DBFC] shadow-soft">
          <div className="w-10 h-10 rounded-xl bg-[#F1EDFF] text-[#6C4CE3] flex items-center justify-center mb-3">
            <Code2 className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-[#241B3D] text-sm mb-1">React + Node Architecture</h3>
          <p className="text-xs text-[#756B8A]">
            Full-stack application powered by Vite React, Express.js REST API, Tailwind styling, and Lucide icons.
          </p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-[#E4DBFC] shadow-soft">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
            <Database className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-[#241B3D] text-sm mb-1">Firebase & Firestore Security</h3>
          <p className="text-xs text-[#756B8A]">
            Strict user-UID data isolation rules guaranteeing privacy and persistent storage for student academic records.
          </p>
        </div>
      </div>

    </div>
  );
};
