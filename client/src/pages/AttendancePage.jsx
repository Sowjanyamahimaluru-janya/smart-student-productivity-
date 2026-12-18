import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { attendanceService } from '../services/attendanceService';
import { PredictionCalculator } from '../components/PredictionCalculator';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { 
  CalendarCheck, 
  Plus, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  History, 
  FileText, 
  Edit3, 
  Trash2, 
  User,
  Hash,
  BookOpen,
  Calendar,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Loader2
} from 'lucide-react';

export const AttendancePage = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Subject Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSubject, setNewSubject] = useState({
    subjectName: '',
    subjectCode: '',
    facultyName: '',
    totalClasses: ''
  });
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  // Mark Attendance Modal State
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [markStatus, setMarkStatus] = useState('present');
  const [markDate, setMarkDate] = useState(new Date().toISOString().split('T')[0]);
  const [markNotes, setMarkNotes] = useState('');
  const [markLoading, setMarkLoading] = useState(false);

  // View History Modal State
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historySubject, setHistorySubject] = useState(null);

  // Edit Subject Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editSubjectData, setEditSubjectData] = useState(null);
  const [editError, setEditError] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  // Subscribe to user's attendance records from Firestore
  useEffect(() => {
    if (!user?.uid) return;
    setLoading(true);
    const unsubscribe = attendanceService.subscribeAttendance(user.uid, (data) => {
      setSubjects(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user?.uid]);

  // Overall attendance calculations strictly based on actual records
  const totalClassesSum = subjects.reduce((a, s) => a + (Number(s.totalClasses) || 0), 0);
  const attendedClassesSum = subjects.reduce((a, s) => a + (Number(s.attendedClasses) || 0), 0);
  const missedClassesSum = Math.max(0, totalClassesSum - attendedClassesSum);
  const overallPct = totalClassesSum > 0 
    ? Number(((attendedClassesSum / totalClassesSum) * 100).toFixed(1)) 
    : 0;
  const isOverallGood = totalClassesSum > 0 && overallPct >= 75;

  // Add Subject Handler with Validation & Duplicate Prevention
  const handleAddSubject = async (e) => {
    e.preventDefault();
    setAddError('');

    const trimmedName = newSubject.subjectName.trim();
    if (!trimmedName) {
      setAddError('Subject Name is required.');
      return;
    }

    setAddLoading(true);
    try {
      // Prevent duplicate subject entries for the same user
      const isDuplicate = await attendanceService.checkDuplicateSubject(
        user.uid,
        trimmedName,
        newSubject.subjectCode
      );

      if (isDuplicate) {
        setAddError(`A subject with name "${trimmedName}" or code "${newSubject.subjectCode}" already exists.`);
        setAddLoading(false);
        return;
      }

      await attendanceService.addSubject(user.uid, {
        subjectName: trimmedName,
        subjectCode: newSubject.subjectCode,
        facultyName: newSubject.facultyName,
        totalClasses: newSubject.totalClasses ? Math.max(0, parseInt(newSubject.totalClasses, 10) || 0) : 0,
        attendedClasses: 0
      });

      setNewSubject({
        subjectName: '',
        subjectCode: '',
        facultyName: '',
        totalClasses: ''
      });
      setShowAddModal(false);
    } catch (err) {
      setAddError(err.message || 'Failed to save subject. Please try again.');
    } finally {
      setAddLoading(false);
    }
  };

  // Mark Attendance Handler
  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    if (!selectedSubject) return;

    setMarkLoading(true);
    try {
      await attendanceService.markSession(
        selectedSubject.id,
        selectedSubject,
        markStatus,
        markDate,
        markNotes
      );
      setShowMarkModal(false);
      setMarkNotes('');
    } catch (err) {
      console.error('Error marking attendance:', err);
    } finally {
      setMarkLoading(false);
    }
  };

  // Edit Subject Handler
  const handleEditSubject = async (e) => {
    e.preventDefault();
    if (!editSubjectData) return;
    setEditError('');

    const trimmedName = editSubjectData.subjectName.trim();
    if (!trimmedName) {
      setEditError('Subject Name is required.');
      return;
    }

    setEditLoading(true);
    try {
      const isDuplicate = await attendanceService.checkDuplicateSubject(
        user.uid,
        trimmedName,
        editSubjectData.subjectCode,
        editSubjectData.id
      );

      if (isDuplicate) {
        setEditError('Another subject with this name or code already exists.');
        setEditLoading(false);
        return;
      }

      await attendanceService.updateSubject(editSubjectData.id, {
        subjectName: trimmedName,
        subjectCode: editSubjectData.subjectCode || '',
        facultyName: editSubjectData.facultyName || '',
        totalClasses: Number(editSubjectData.totalClasses) || 0,
        attendedClasses: Number(editSubjectData.attendedClasses) || 0
      });
      setShowEditModal(false);
    } catch (err) {
      setEditError(err.message || 'Failed to update subject.');
    } finally {
      setEditLoading(false);
    }
  };

  // Delete Subject Handler with Confirmation
  const handleDeleteSubject = async (subject) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${subject.subjectName}"?\n\nThis will permanently delete this subject and all its attendance history records.`
    );
    if (confirmed) {
      try {
        await attendanceService.deleteSubject(subject.id);
      } catch (err) {
        console.error('Error deleting subject:', err);
      }
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#241B3D] tracking-tight flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3]">
              <CalendarCheck className="w-7 h-7" />
            </div>
            Attendance Management
          </h1>
          <p className="text-xs sm:text-sm text-[#756B8A] mt-1">
            Track user-created courses, calculate attendance percentages, and maintain the 75% requirement.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E4DBFC] bg-white hover:bg-[#F1EDFF] text-[#241B3D] font-bold text-xs shadow-soft transition-all"
          >
            <FileText className="w-4 h-4 text-[#6C4CE3]" />
            <span>View Report PDF</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setAddError('');
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs shadow-md shadow-[#6C4CE3]/20 transition-all hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Course</span>
          </button>
        </div>
      </div>

      {/* Attendance Summary Banner (0% and 0 classes for new users) */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        
        {/* Overall Attendance Card */}
        <div className="p-5 bg-white rounded-3xl border border-[#E4DBFC] shadow-soft">
          <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">Overall Attendance</p>
          <div className="flex items-baseline gap-2 mt-2">
            <span className={`text-3xl font-extrabold ${
              totalClassesSum === 0 
                ? 'text-[#241B3D]' 
                : isOverallGood ? 'text-emerald-600' : 'text-rose-600'
            }`}>
              {overallPct}%
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              totalClassesSum === 0
                ? 'bg-[#F1EDFF] text-[#6C4CE3]'
                : isOverallGood 
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}>
              {totalClassesSum === 0 ? 'No Classes' : isOverallGood ? '≥ 75% Safe' : '< 75% Shortage'}
            </span>
          </div>
          <p className="text-xs text-[#756B8A] mt-1">Target: Minimum 75%</p>
        </div>

        {/* Total Classes Held */}
        <div className="p-5 bg-white rounded-3xl border border-[#E4DBFC] shadow-soft">
          <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">Total Classes Held</p>
          <p className="text-3xl font-extrabold text-[#241B3D] mt-2">{totalClassesSum}</p>
          <p className="text-xs text-[#756B8A] mt-1">Across all registered subjects</p>
        </div>

        {/* Classes Attended */}
        <div className="p-5 bg-white rounded-3xl border border-[#E4DBFC] shadow-soft">
          <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Classes Attended</p>
          <p className="text-3xl font-extrabold text-emerald-600 mt-2">{attendedClassesSum}</p>
          <p className="text-xs text-[#756B8A] mt-1">Present mark registered</p>
        </div>

        {/* Classes Missed */}
        <div className="p-5 bg-white rounded-3xl border border-[#E4DBFC] shadow-soft">
          <p className="text-xs font-bold text-rose-700 uppercase tracking-wider">Classes Missed</p>
          <p className="text-3xl font-extrabold text-rose-600 mt-2">{missedClassesSum}</p>
          <p className="text-xs text-[#756B8A] mt-1">Absences recorded</p>
        </div>
      </div>

      {/* Critical Shortage Warning ONLY if student has classes and overall < 75% */}
      {totalClassesSum > 0 && !isOverallGood && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 shadow-sm animate-pulse-slow">
          <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-sm">Attendance Shortage Alert (&lt; 75%)</p>
            <p className="mt-0.5">
              Your overall attendance is currently {overallPct}%, which is below the mandatory 75% college requirement. Use the predictor below to plan upcoming attendance.
            </p>
          </div>
        </div>
      )}

      {/* Live Interactive Future Attendance Predictor */}
      <PredictionCalculator subjects={subjects} />

      {/* Subject-Wise Attendance Breakdown Table */}
      <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-base font-bold text-[#241B3D] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#6C4CE3]" />
              Subject-Wise Attendance Breakdown
            </h2>
            <p className="text-xs text-[#756B8A] mt-0.5">
              Every newly created course appears dynamically below. Mark daily sessions, view logs, or edit details.
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#F1EDFF] text-[#6C4CE3]">
            {subjects.length} Course{subjects.length === 1 ? '' : 's'} Created
          </span>
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-xs text-[#756B8A]">
            <Loader2 className="w-7 h-7 text-[#6C4CE3] animate-spin" />
            <span>Loading user subjects from Firestore...</span>
          </div>
        ) : subjects.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F1EDFF] text-[11px] font-bold text-[#756B8A] uppercase tracking-wider bg-[#F8F6FF]/60">
                  <th className="py-3 px-4 rounded-l-xl">Subject & Faculty</th>
                  <th className="py-3 px-3">Subject Code</th>
                  <th className="py-3 px-3">Total Classes</th>
                  <th className="py-3 px-3">Attended</th>
                  <th className="py-3 px-3">Missed</th>
                  <th className="py-3 px-3">Attendance %</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDFF] text-xs font-medium text-[#241B3D]">
                {subjects.map((sub) => {
                  const total = Number(sub.totalClasses) || 0;
                  const attended = Number(sub.attendedClasses) || 0;
                  const missed = sub.missedClasses ?? Math.max(0, total - attended);
                  const pct = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;
                  const isGood = total > 0 && pct >= 75;

                  return (
                    <tr key={sub.id} className="hover:bg-[#F8F6FF] transition-colors">
                      
                      {/* Subject Name & Faculty */}
                      <td className="py-4 px-4 font-bold text-[#241B3D]">
                        <div className="flex flex-col">
                          <span className="text-sm">{sub.subjectName}</span>
                          {sub.facultyName && (
                            <span className="text-[11px] font-normal text-[#756B8A] flex items-center gap-1 mt-0.5">
                              <User className="w-3 h-3 text-[#A78BFA]" />
                              Faculty: {sub.facultyName}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Subject Code */}
                      <td className="py-4 px-3 font-mono font-semibold text-[#6C4CE3]">
                        {sub.subjectCode || '—'}
                      </td>

                      {/* Total Classes */}
                      <td className="py-4 px-3 font-semibold text-[#241B3D]">{total}</td>

                      {/* Classes Attended */}
                      <td className="py-4 px-3 font-semibold text-emerald-600">
                        {attended}
                      </td>

                      {/* Classes Missed */}
                      <td className="py-4 px-3 font-semibold text-rose-600">
                        {missed}
                      </td>

                      {/* Attendance Percentage */}
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-2">
                          <span className={`font-extrabold text-sm ${
                            total === 0 
                              ? 'text-[#756B8A]' 
                              : isGood ? 'text-emerald-700' : 'text-rose-700'
                          }`}>
                            {pct}%
                          </span>
                          <div className="w-16 bg-[#F1EDFF] rounded-full h-1.5 overflow-hidden hidden sm:block">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                total === 0 ? 'bg-slate-300' : isGood ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td className="py-4 px-3">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          total === 0
                            ? 'bg-[#F1EDFF] text-[#6C4CE3]'
                            : isGood 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {total === 0 ? (
                            'No Classes'
                          ) : isGood ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Eligible</span>
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="w-3 h-3" />
                              <span>Shortage (&lt;75%)</span>
                            </>
                          )}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          
                          {/* Mark Attendance Button */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSubject(sub);
                              setShowMarkModal(true);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1 hover:scale-105"
                            title="Mark attendance for today's session"
                          >
                            <CalendarCheck className="w-3.5 h-3.5" />
                            <span>Mark</span>
                          </button>

                          {/* View History Button */}
                          <button
                            type="button"
                            onClick={() => {
                              setHistorySubject(sub);
                              setShowHistoryModal(true);
                            }}
                            className="p-1.5 text-[#756B8A] hover:text-[#6C4CE3] hover:bg-[#F1EDFF] rounded-lg transition-colors"
                            title="View attendance history log"
                          >
                            <History className="w-4 h-4" />
                          </button>

                          {/* Edit Subject */}
                          <button
                            type="button"
                            onClick={() => {
                              setEditError('');
                              setEditSubjectData({
                                ...sub,
                                facultyName: sub.facultyName || ''
                              });
                              setShowEditModal(true);
                            }}
                            className="p-1.5 text-[#756B8A] hover:text-[#6C4CE3] hover:bg-[#F1EDFF] rounded-lg transition-colors"
                            title="Edit subject details"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {/* Delete Subject */}
                          <button
                            type="button"
                            onClick={() => handleDeleteSubject(sub)}
                            className="p-1.5 text-[#756B8A] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete subject"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Empty state for new users with no subjects added */
          <EmptyState
            title="No subjects added yet"
            message="Add your first subject to get started tracking class attendance, predicting shortages, and generating reports."
            actionText="Add Course"
            onAction={() => {
              setAddError('');
              setShowAddModal(true);
            }}
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: ADD USER-CREATED SUBJECT                                         */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Course / Subject"
      >
        <form onSubmit={handleAddSubject} className="space-y-4">
          
          {addError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{addError}</span>
            </div>
          )}

          {/* Subject Name (Required) */}
          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Subject Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Operating Systems"
              value={newSubject.subjectName}
              onChange={(e) => setNewSubject({ ...newSubject, subjectName: e.target.value })}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
            />
          </div>

          {/* Subject Code (Optional) & Faculty Name (Optional) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Subject Code (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. CS501"
                value={newSubject.subjectCode}
                onChange={(e) => setNewSubject({ ...newSubject, subjectCode: e.target.value.toUpperCase() })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white uppercase font-mono text-[#241B3D]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Faculty Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Dr. A. Sharma"
                value={newSubject.facultyName}
                onChange={(e) => setNewSubject({ ...newSubject, facultyName: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
              />
            </div>
          </div>

          {/* Total Classes (Optional) */}
          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Total Classes (Optional)
            </label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={newSubject.totalClasses}
              onChange={(e) => setNewSubject({ ...newSubject, totalClasses: e.target.value })}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
            />
            <p className="text-[11px] text-[#756B8A] mt-1">
              Leave empty or enter past classes held if configuring an ongoing semester.
            </p>
          </div>

          {/* Buttons: Save Subject and Cancel */}
          <div className="pt-3 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2.5 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] hover:text-[#241B3D] rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addLoading}
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-md shadow-[#6C4CE3]/20 transition-all disabled:opacity-50 flex items-center gap-1.5"
            >
              {addLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Subject</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 2: MARK ATTENDANCE                                                  */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showMarkModal}
        onClose={() => setShowMarkModal(false)}
        title={`Mark Attendance: ${selectedSubject?.subjectName || ''}`}
      >
        <form onSubmit={handleMarkAttendance} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-2">
              Attendance Status *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMarkStatus('present')}
                className={`py-3 px-4 rounded-xl border flex items-center justify-center gap-2 font-bold text-sm transition-all ${
                  markStatus === 'present'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                    : 'bg-white text-[#241B3D] border-[#E4DBFC] hover:bg-[#F8F6FF]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Present</span>
              </button>

              <button
                type="button"
                onClick={() => setMarkStatus('absent')}
                className={`py-3 px-4 rounded-xl border flex items-center justify-center gap-2 font-bold text-sm transition-all ${
                  markStatus === 'absent'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                    : 'bg-white text-[#241B3D] border-[#E4DBFC] hover:bg-[#F8F6FF]'
                }`}
              >
                <XCircle className="w-4 h-4" />
                <span>Absent</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Class Date
            </label>
            <input
              type="date"
              value={markDate}
              onChange={(e) => setMarkDate(e.target.value)}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Lecture Topic / Note (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Chapter 4: Virtual Memory Management"
              value={markNotes}
              onChange={(e) => setMarkNotes(e.target.value)}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowMarkModal(false)}
              className="px-4 py-2.5 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={markLoading}
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-md shadow-[#6C4CE3]/20 flex items-center gap-1.5"
            >
              {markLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Record</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 3: ATTENDANCE HISTORY LOG                                           */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        title={`Session History: ${historySubject?.subjectName || ''}`}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="p-3.5 bg-[#F8F6FF] rounded-2xl border border-[#E4DBFC] flex items-center justify-between text-xs text-[#241B3D]">
            <span>Total Logged: <strong>{historySubject?.totalClasses || 0}</strong></span>
            <span>Attended: <strong className="text-emerald-700">{historySubject?.attendedClasses || 0}</strong></span>
            <span>Missed: <strong className="text-rose-700">{historySubject?.missedClasses || 0}</strong></span>
            <span>Percentage: <strong className="text-[#6C4CE3]">{historySubject?.percentage || 0}%</strong></span>
          </div>

          {historySubject?.history && historySubject.history.length > 0 ? (
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {historySubject.history.map((h, i) => (
                <div
                  key={h.id || i}
                  className="p-3 rounded-2xl border border-[#E4DBFC] flex items-center justify-between text-xs bg-white"
                >
                  <div className="flex items-center gap-2.5">
                    {h.status === 'present' ? (
                      <span className="p-1 rounded-md bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                    ) : (
                      <span className="p-1 rounded-md bg-rose-100 text-rose-700">
                        <XCircle className="w-4 h-4" />
                      </span>
                    )}
                    <div>
                      <p className="font-bold text-[#241B3D] capitalize">{h.status}</p>
                      {h.notes && <p className="text-[#756B8A] text-[11px]">{h.notes}</p>}
                    </div>
                  </div>
                  <span className="text-[#756B8A] font-mono text-[11px]">{h.date}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-[#756B8A]">
              No individual session logs recorded yet. Use the "Mark" button to register class attendance.
            </div>
          )}

          <div className="pt-2 text-right">
            <button
              type="button"
              onClick={() => setShowHistoryModal(false)}
              className="px-4 py-2 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 4: EDIT SUBJECT                                                     */}
      {/* ========================================================================= */}
      {editSubjectData && (
        <Modal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          title="Edit Course Details"
        >
          <form onSubmit={handleEditSubject} className="space-y-4">
            
            {editError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Subject Name *
              </label>
              <input
                type="text"
                required
                value={editSubjectData.subjectName}
                onChange={(e) => setEditSubjectData({ ...editSubjectData, subjectName: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Subject Code
                </label>
                <input
                  type="text"
                  value={editSubjectData.subjectCode || ''}
                  onChange={(e) => setEditSubjectData({ ...editSubjectData, subjectCode: e.target.value.toUpperCase() })}
                  className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white uppercase font-mono text-[#241B3D]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Faculty Name
                </label>
                <input
                  type="text"
                  value={editSubjectData.facultyName || ''}
                  onChange={(e) => setEditSubjectData({ ...editSubjectData, facultyName: e.target.value })}
                  className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Total Classes
                </label>
                <input
                  type="number"
                  min="0"
                  value={editSubjectData.totalClasses}
                  onChange={(e) => setEditSubjectData({ ...editSubjectData, totalClasses: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                  className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Classes Attended
                </label>
                <input
                  type="number"
                  min="0"
                  value={editSubjectData.attendedClasses}
                  onChange={(e) => setEditSubjectData({ ...editSubjectData, attendedClasses: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                  className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2.5 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editLoading}
                className="px-5 py-2.5 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-md shadow-[#6C4CE3]/20 flex items-center gap-1.5"
              >
                {editLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
};
