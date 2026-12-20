import React, { useState, useEffect } from 'react';
import { Calculator, ArrowRight, CheckCircle2, AlertTriangle, Sparkles, BookOpen, Info } from 'lucide-react';
import { attendanceService } from '../services/attendanceService';

export const PredictionCalculator = ({ subjects = [] }) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState('overall');
  const [classesToAttendInput, setClassesToAttendInput] = useState('');
  const [classesToMissInput, setClassesToMissInput] = useState('');

  // Keep selection valid if subjects list changes
  useEffect(() => {
    if (selectedSubjectId !== 'overall' && !subjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId('overall');
    }
  }, [subjects, selectedSubjectId]);

  // Empty state when no subjects are registered
  if (!subjects || subjects.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3]">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#241B3D] text-base flex items-center gap-2 flex-wrap">
              Future Attendance Predictor
              <span className="text-[10px] bg-[#F1EDFF] text-[#6C4CE3] font-bold px-2.5 py-0.5 rounded-full border border-[#E4DBFC] flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Live Simulator
              </span>
            </h3>
            <p className="text-xs text-[#756B8A]">
              Uses actual recorded Present and Absent sessions to simulate upcoming classes.
            </p>
          </div>
        </div>

        <div className="mt-4 p-5 rounded-2xl bg-[#F8F6FF] border border-dashed border-[#E4DBFC] text-center text-xs text-[#756B8A]">
          <BookOpen className="w-7 h-7 text-[#A78BFA] mx-auto mb-2" />
          <p className="font-semibold text-[#241B3D]">No subjects added yet.</p>
          <p className="mt-0.5">Add your first subject and record attendance to simulate future classes.</p>
        </div>
      </div>
    );
  }

  // Derive current counts strictly from actual recorded attendance
  let currentAttended = 0;
  let currentTotal = 0;
  let subjectName = 'All Subjects Combined (Overall)';

  if (selectedSubjectId === 'overall') {
    const overall = attendanceService.computeOverallStats(subjects);
    currentAttended = overall.attendedClasses;
    currentTotal = overall.totalClasses;
  } else {
    const sub = subjects.find((s) => s.id === selectedSubjectId);
    if (sub) {
      const stats = attendanceService.computeSubjectStats(sub);
      currentAttended = stats.attendedClasses;
      currentTotal = stats.totalClasses;
      subjectName = sub.subjectName;
    }
  }

  const parsedAttend = classesToAttendInput === '' ? 0 : Math.max(0, parseInt(classesToAttendInput, 10) || 0);
  const parsedMiss = classesToMissInput === '' ? 0 : Math.max(0, parseInt(classesToMissInput, 10) || 0);
  const hasFutureInput = parsedAttend > 0 || parsedMiss > 0;

  const prediction = attendanceService.calculatePrediction(
    currentAttended,
    currentTotal,
    parsedAttend,
    parsedMiss
  );

  const handleNumberInput = (setter) => (e) => {
    const val = e.target.value;
    if (val === '') {
      setter('');
      return;
    }
    const num = Math.max(0, Math.min(500, parseInt(val, 10) || 0));
    setter(String(num));
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3]">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#241B3D] text-base flex items-center gap-2 flex-wrap">
              Future Attendance Predictor
              <span className="text-[10px] bg-[#F1EDFF] text-[#6C4CE3] font-bold px-2.5 py-0.5 rounded-full border border-[#E4DBFC] flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Live Simulator
              </span>
            </h3>
            <p className="text-xs text-[#756B8A]">
              Formula: (Current Attended + Future Attended) ÷ (Current Held + Future Attended + Future Missed) × 100
            </p>
          </div>
        </div>
        {(classesToAttendInput !== '' || classesToMissInput !== '') && (
          <button
            type="button"
            onClick={() => {
              setClassesToAttendInput('');
              setClassesToMissInput('');
            }}
            className="text-xs font-bold text-[#6C4CE3] hover:text-[#5133B8] hover:underline self-start sm:self-center"
          >
            Clear inputs
          </button>
        )}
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
            {subjects.map((s) => {
              const st = attendanceService.computeSubjectStats(s);
              return (
                <option key={s.id} value={s.id}>
                  {s.subjectName} {s.subjectCode ? `(${s.subjectCode})` : ''} —{' '}
                  {st.hasRecords ? `${st.percentage}% (${st.attendedClasses}/${st.totalClasses})` : 'No records yet'}
                </option>
              );
            })}
          </select>
        </div>

        {/* Upcoming classes to attend */}
        <div>
          <label className="block text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1">
            Upcoming Classes to Attend
          </label>
          <input
            type="number"
            min="0"
            max="500"
            placeholder="0"
            value={classesToAttendInput}
            onChange={handleNumberInput(setClassesToAttendInput)}
            className="w-full text-sm rounded-xl border border-emerald-300 px-3.5 py-2.5 bg-white text-[#241B3D] focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <p className="text-[11px] text-[#756B8A] mt-1">Future sessions you plan to attend</p>
        </div>

        {/* Upcoming classes might miss */}
        <div>
          <label className="block text-xs font-bold text-rose-700 uppercase tracking-wider mb-1">
            Upcoming Classes You Might Miss
          </label>
          <input
            type="number"
            min="0"
            max="500"
            placeholder="0"
            value={classesToMissInput}
            onChange={handleNumberInput(setClassesToMissInput)}
            className="w-full text-sm rounded-xl border border-rose-300 px-3.5 py-2.5 bg-white text-[#241B3D] focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <p className="text-[11px] text-[#756B8A] mt-1">Future sessions you might miss</p>
        </div>
      </div>

      {/* Clear Current vs Predicted Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-stretch">
        {/* CURRENT ATTENDANCE CARD */}
        <div className="lg:col-span-5 p-4 rounded-2xl bg-[#F8F6FF] border border-[#E4DBFC] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#756B8A]">
                Current Recorded Attendance
              </span>
              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                  !prediction.hasCurrentRecords
                    ? 'bg-[#F1EDFF] text-[#6C4CE3]'
                    : prediction.isCurrentSafe
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                }`}
              >
                {!prediction.hasCurrentRecords
                  ? 'No records'
                  : prediction.isCurrentSafe
                    ? 'Safe (≥ 75%)'
                    : 'Below 75%'}
              </span>
            </div>
            <p className="text-xs font-semibold text-[#241B3D] mt-1 truncate" title={subjectName}>
              {subjectName}
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`text-2xl font-extrabold ${
                  !prediction.hasCurrentRecords
                    ? 'text-[#241B3D]'
                    : prediction.isCurrentSafe
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                }`}
              >
                {prediction.hasCurrentRecords ? `${prediction.currentPercentage}%` : '—'}
              </span>
              <span className="text-xs text-[#756B8A]">
                {prediction.hasCurrentRecords
                  ? `${prediction.currentAttended} attended / ${prediction.currentTotal} held`
                  : 'No attendance records yet'}
              </span>
            </div>
          </div>
          {prediction.hasCurrentRecords && prediction.isCurrentBelow75 && (
            <p className="text-[11px] text-rose-700 font-semibold mt-2">
              Needs {prediction.currentClassesToReach75} more consecutive class
              {prediction.currentClassesToReach75 === 1 ? '' : 'es'} to reach 75%.
            </p>
          )}
          {prediction.hasCurrentRecords && prediction.isCurrentSafe && (
            <p className="text-[11px] text-emerald-700 font-semibold mt-2">
              Currently safe. Can miss up to {prediction.currentClassesCanMiss} class
              {prediction.currentClassesCanMiss === 1 ? '' : 'es'} while staying ≥ 75%.
            </p>
          )}
        </div>

        {/* Arrow Separator */}
        <div className="hidden lg:flex lg:col-span-1 items-center justify-center">
          <div className="w-9 h-9 rounded-full bg-[#F1EDFF] text-[#6C4CE3] flex items-center justify-center border border-[#E4DBFC]">
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        {/* PREDICTED ATTENDANCE CARD */}
        <div
          className={`lg:col-span-5 p-4 rounded-2xl border flex flex-col justify-between transition-all ${
            !prediction.hasProjectedRecords
              ? 'bg-[#F8F6FF] border-[#E4DBFC]'
              : !hasFutureInput
                ? 'bg-white border-[#E4DBFC]'
                : prediction.meetsThreshold
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-rose-50/70 border-rose-200'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#756B8A]">
                Predicted Attendance
              </span>
              {prediction.hasProjectedRecords && (
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                    prediction.meetsThreshold
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {prediction.meetsThreshold ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" /> Safe
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3 h-3" /> Below 75%
                    </>
                  )}
                </span>
              )}
            </div>

            {prediction.hasProjectedRecords ? (
              <>
                <div className="mt-2 flex items-baseline gap-2">
                  <span
                    className={`text-2xl font-extrabold ${
                      prediction.meetsThreshold ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {prediction.projectedPercentage}%
                  </span>
                  <span className="text-xs text-[#756B8A]">
                    {prediction.projectedAttended} attended / {prediction.projectedTotal} held
                  </span>
                </div>
                <p className="text-[11px] text-[#756B8A] mt-1">
                  {hasFutureInput
                    ? `Simulation: +${prediction.futureAttended} present, +${prediction.futureMissed} absent.`
                    : 'Enter upcoming classes above to simulate changes.'}
                </p>
              </>
            ) : (
              <div className="mt-2 flex items-start gap-2 text-xs text-[#756B8A]">
                <Info className="w-4 h-4 text-[#6C4CE3] flex-shrink-0 mt-0.5" />
                <p>
                  No attendance records yet. Enter upcoming classes to attend or miss to preview your predicted percentage.
                </p>
              </div>
            )}
          </div>

          {prediction.hasProjectedRecords && (
            <p
              className={`text-[11px] font-semibold mt-2 ${
                prediction.meetsThreshold ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {prediction.classesToReach75 > 0
                ? `After this scenario, you would need ${prediction.classesToReach75} additional consecutive class${prediction.classesToReach75 === 1 ? '' : 'es'} to reach 75%.`
                : `After this scenario, you can miss up to ${prediction.classesCanBunk} more class${prediction.classesCanBunk === 1 ? '' : 'es'} without dropping below 75%.`}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
