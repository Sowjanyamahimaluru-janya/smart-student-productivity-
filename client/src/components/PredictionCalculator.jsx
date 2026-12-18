import React, { useState, useEffect } from 'react';
import { Calculator, ArrowRight, CheckCircle2, AlertTriangle, Sparkles, BookOpen } from 'lucide-react';
import { attendanceService } from '../services/attendanceService';

export const PredictionCalculator = ({ subjects = [] }) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState('overall');
  const [classesToAttend, setClassesToAttend] = useState(3);
  const [classesToMiss, setClassesToMiss] = useState(0);

  // Synchronize selection if subjects change
  useEffect(() => {
    if (selectedSubjectId !== 'overall' && !subjects.some(s => s.id === selectedSubjectId)) {
      setSelectedSubjectId('overall');
    }
  }, [subjects, selectedSubjectId]);

  // If no subjects added yet by the user
  if (!subjects || subjects.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3]">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#241B3D] text-base flex items-center gap-2">
              Future Attendance Predictor
              <span className="text-[10px] bg-[#F1EDFF] text-[#6C4CE3] font-bold px-2.5 py-0.5 rounded-full border border-[#E4DBFC] flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Live Simulator
              </span>
            </h3>
            <p className="text-xs text-[#756B8A]">
              Calculates how attending or missing future classes impacts your semester eligibility.
            </p>
          </div>
        </div>

        <div className="mt-4 p-5 rounded-2xl bg-[#F8F6FF] border border-dashed border-[#E4DBFC] text-center text-xs text-[#756B8A]">
          <BookOpen className="w-7 h-7 text-[#A78BFA] mx-auto mb-2" />
          <p className="font-semibold text-[#241B3D]">No subjects added yet.</p>
          <p className="mt-0.5">Add your first subject to start calculating future class attendance predictions.</p>
        </div>
      </div>
    );
  }

  // Derive current subject stats or aggregate overall
  let currentAttended = 0;
  let currentTotal = 0;
  let subjectName = 'All Subjects Combined (Overall)';

  if (selectedSubjectId === 'overall') {
    currentTotal = subjects.reduce((a, s) => a + (Number(s.totalClasses) || 0), 0);
    currentAttended = subjects.reduce((a, s) => a + (Number(s.attendedClasses) || 0), 0);
  } else {
    const sub = subjects.find(s => s.id === selectedSubjectId);
    if (sub) {
      currentTotal = Number(sub.totalClasses) || 0;
      currentAttended = Number(sub.attendedClasses) || 0;
      subjectName = sub.subjectName;
    }
  }

  const prediction = attendanceService.calculatePrediction(
    currentAttended,
    currentTotal,
    classesToAttend,
    classesToMiss
  );

  return (
    <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3]">
          <Calculator className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-[#241B3D] text-base flex items-center gap-2">
            Future Attendance Predictor
            <span className="text-[10px] bg-[#F1EDFF] text-[#6C4CE3] font-bold px-2.5 py-0.5 rounded-full border border-[#E4DBFC] flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Live Simulator
            </span>
          </h3>
          <p className="text-xs text-[#756B8A]">
            Calculate what happens if you attend or miss upcoming classes based on actual saved records.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        {/* Target Subject Selector */}
        <div>
          <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
            Select Course / Subject
          </label>
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 bg-white text-[#241B3D] focus:outline-none focus:ring-2 focus:ring-[#6C4CE3]"
          >
            <option value="overall">All Subjects Combined (Overall)</option>
            {subjects.map(s => (
              <option key={s.id} value={s.id}>
                {s.subjectName} {s.subjectCode ? `(${s.subjectCode})` : ''} - {s.percentage}%
              </option>
            ))}
          </select>
        </div>

        {/* Future classes to attend */}
        <div>
          <label className="block text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1">
            Classes You Will Attend (+)
          </label>
          <input
            type="number"
            min="0"
            max="100"
            value={classesToAttend}
            onChange={(e) => setClassesToAttend(Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="w-full text-sm rounded-xl border border-emerald-300 px-3.5 py-2.5 bg-white text-[#241B3D] focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Future classes missed */}
        <div>
          <label className="block text-xs font-bold text-rose-700 uppercase tracking-wider mb-1">
            Classes You Might Miss (-)
          </label>
          <input
            type="number"
            min="0"
            max="100"
            value={classesToMiss}
            onChange={(e) => setClassesToMiss(Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="w-full text-sm rounded-xl border border-rose-300 px-3.5 py-2.5 bg-white text-[#241B3D] focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
        </div>
      </div>

      {/* Prediction Output Card */}
      <div className={`p-4 rounded-2xl border transition-all ${
        prediction.meetsThreshold 
          ? 'bg-emerald-50/70 border-emerald-200' 
          : 'bg-rose-50/70 border-rose-200'
      }`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${
              prediction.meetsThreshold ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
            }`}>
              {prediction.meetsThreshold ? <CheckCircle2 className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
            </div>
            <div>
              <p className="text-xs text-[#756B8A] font-medium">Predicted Attendance for {subjectName}</p>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold text-[#756B8A] line-through opacity-70">
                  {prediction.currentPercentage}%
                </span>
                <ArrowRight className="w-4 h-4 text-[#A78BFA]" />
                <span className={`text-2xl font-extrabold ${
                  prediction.meetsThreshold ? 'text-emerald-700' : 'text-rose-700'
                }`}>
                  {prediction.projectedPercentage}%
                </span>
              </div>
            </div>
          </div>

          <div className="text-right sm:border-l sm:border-[#E4DBFC] sm:pl-4 text-xs">
            <p className="text-[#241B3D] font-medium">
              Projected Attended: <strong className="text-[#241B3D]">{prediction.projectedAttended} / {prediction.projectedTotal}</strong>
            </p>
            {prediction.classesToReach75 > 0 ? (
              <p className="text-rose-700 font-bold mt-1">
                ⚠️ Need {prediction.classesToReach75} consecutive classes to hit 75%
              </p>
            ) : prediction.projectedTotal > 0 ? (
              <p className="text-emerald-700 font-bold mt-1">
                🎉 Safe! You can miss up to {prediction.classesCanBunk} class{prediction.classesCanBunk === 1 ? '' : 'es'} without dropping below 75%.
              </p>
            ) : (
              <p className="text-[#756B8A] mt-1">Add classes or future attendance to calculate prediction.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
