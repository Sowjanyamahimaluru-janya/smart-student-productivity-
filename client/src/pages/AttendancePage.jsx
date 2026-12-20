import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { attendanceService } from '../services/attendanceService';
import { getLocalDateStr } from '../utils/dateUtils';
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
  BookOpen,
  ShieldAlert,
  Loader2,
  Info,
  Save,
  Check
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
    plannedClasses: ''
  });
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  // Inline Quick Mark Attendance Panel State
  const todayStr = getLocalDateStr();
  const [quickSubjectId, setQuickSubjectId] = useState('');
  const [quickDate, setQuickDate] = useState(todayStr);
  const [quickStatus, setQuickStatus] = useState('present');
  const [quickNotes, setQuickNotes] = useState('');
  const [quickError, setQuickError] = useState('');
  const [quickSuccess, setQuickSuccess] = useState('');
  const [quickDuplicate, setQuickDuplicate] = useState(null);
  const [quickLoading, setQuickLoading] = useState(false);

  // Mark Attendance Modal State (per-subject quick button)
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [markStatus, setMarkStatus] = useState('present');
  const [markDate, setMarkDate] = useState(todayStr);
  const [markNotes, setMarkNotes] = useState('');
  const [markError, setMarkError] = useState('');
  const [markDuplicate, setMarkDuplicate] = useState(null);
  const [markLoading, setMarkLoading] = useState(false);

  // View History & Edit Attendance Records Modal State
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historySubjectId, setHistorySubjectId] = useState(null);
  const [editingLogId, setEditingLogId] = useState(null);
  const [editLogForm, setEditLogForm] = useState({ date: '', status: 'present', notes: '' });
  const [editLogError, setEditLogError] = useState('');
  const [editLogLoading, setEditLogLoading] = useState(false);

  // Edit Subject Metadata Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editSubjectData, setEditSubjectData] = useState(null);
  const [editError, setEditError] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  // Subscribe to user's attendance records from Firestore (UID-isolated)
  useEffect(() => {
    if (!user?.uid) {
      setSubjects([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribe = attendanceService.subscribeAttendance(user.uid, (data) => {
      setSubjects(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user?.uid]);

  // Keep quick mark subject selection valid
  useEffect(() => {
    if (subjects.length === 0) {
      setQuickSubjectId('');
    } else if (!quickSubjectId || !subjects.some((s) => s.id === quickSubjectId)) {
      setQuickSubjectId(subjects[0].id);
    }
  }, [subjects, quickSubjectId]);

  // Live duplicate-date check for inline quick mark panel
  useEffect(() => {
    if (!quickSubjectId || !quickDate) {
      setQuickDuplicate(null);
      return;
    }
    const sub = subjects.find((s) => s.id === quickSubjectId);
    if (!sub) {
      setQuickDuplicate(null);
      return;
    }
    const dup = attendanceService.findSessionByDate(sub, quickDate);
    setQuickDuplicate(dup);
  }, [quickSubjectId, quickDate, subjects]);

  // Live duplicate-date check for per-subject Mark modal
  useEffect(() => {
    if (!showMarkModal || !selectedSubject || !markDate) {
      setMarkDuplicate(null);
      return;
    }
    const liveSub = subjects.find((s) => s.id === selectedSubject.id) || selectedSubject;
    const dup = attendanceService.findSessionByDate(liveSub, markDate);
    setMarkDuplicate(dup);
  }, [showMarkModal, selectedSubject, markDate, subjects]);

  // Always derive historySubject from the live subjects array so edits reflect immediately
  const historySubject = subjects.find((s) => s.id === historySubjectId) || null;

  // Overall stats computed strictly from recorded Present + Absent sessions
  const overall = attendanceService.computeOverallStats(subjects);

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
      const isDuplicate = await attendanceService.checkDuplicateSubject(
        user.uid,
        trimmedName,
        newSubject.subjectCode
      );

      if (isDuplicate) {
        setAddError(
          `A subject with name "${trimmedName}"${newSubject.subjectCode ? ` or code "${newSubject.subjectCode}"` : ''} already exists.`
        );
        setAddLoading(false);
        return;
      }

      const created = await attendanceService.addSubject(user.uid, {
        subjectName: trimmedName,
        subjectCode: newSubject.subjectCode,
        facultyName: newSubject.facultyName,
        plannedClasses: newSubject.plannedClasses
          ? Math.max(0, parseInt(newSubject.plannedClasses, 10) || 0)
          : 0
      });

      setNewSubject({
        subjectName: '',
        subjectCode: '',
        facultyName: '',
        plannedClasses: ''
      });
      if (created?.id) setQuickSubjectId(created.id);
      setShowAddModal(false);
    } catch (err) {
      setAddError(err.message || 'Failed to save subject. Please try again.');
    } finally {
      setAddLoading(false);
    }
  };

  // Helper to open History Modal directly focused on editing a specific record
  const openEditRecordInHistory = (subjectId, existingLog) => {
    setShowMarkModal(false);
    setHistorySubjectId(subjectId);
    setEditingLogId(existingLog.id);
    setEditLogForm({
      date: existingLog.date,
      status: existingLog.status,
      notes: existingLog.notes || ''
    });
    setEditLogError('');
    setShowHistoryModal(true);
  };

  // Inline Quick Mark Attendance Submit Handler
  const handleQuickMarkSubmit = async (e) => {
    e.preventDefault();
    setQuickError('');
    setQuickSuccess('');

    const sub = subjects.find((s) => s.id === quickSubjectId);
    if (!sub) {
      setQuickError('Please select a registered subject.');
      return;
    }
    if (!quickDate) {
      setQuickError('Please select a valid class date.');
      return;
    }

    setQuickLoading(true);
    try {
      await attendanceService.markSession(sub.id, sub, quickStatus, quickDate, quickNotes);
      setQuickSuccess(
        `Recorded ${quickStatus === 'present' ? 'Present' : 'Absent'} for ${sub.subjectName} on ${quickDate}.`
      );
      setQuickNotes('');
      setTimeout(() => setQuickSuccess(''), 4000);
    } catch (err) {
      setQuickError(err.message || 'Failed to record attendance.');
    } finally {
      setQuickLoading(false);
    }
  };

  // Modal Mark Attendance Handler
  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    if (!selectedSubject) return;
    setMarkError('');

    const liveSub = subjects.find((s) => s.id === selectedSubject.id) || selectedSubject;
    if (!markDate) {
      setMarkError('Please select a class date.');
      return;
    }

    setMarkLoading(true);
    try {
      await attendanceService.markSession(liveSub.id, liveSub, markStatus, markDate, markNotes);
      setShowMarkModal(false);
      setMarkNotes('');
      setMarkError('');
    } catch (err) {
      setMarkError(err.message || 'Failed to save attendance record.');
    } finally {
      setMarkLoading(false);
    }
  };

  // Save edited session record inside History modal
  const handleSaveEditedLog = async (e) => {
    e.preventDefault();
    if (!historySubject || !editingLogId) return;
    setEditLogError('');

    if (!editLogForm.date) {
      setEditLogError('Please select a valid date.');
      return;
    }

    setEditLogLoading(true);
    try {
      await attendanceService.updateSessionRecord(historySubject.id, historySubject, editingLogId, editLogForm);
      setEditingLogId(null);
    } catch (err) {
      setEditLogError(err.message || 'Failed to update attendance record.');
    } finally {
      setEditLogLoading(false);
    }
  };

  // Delete an individual session record inside History modal
  const handleDeleteLog = async (log) => {
    if (!historySubject) return;
    const confirmed = window.confirm(
      `Delete the ${log.status.toUpperCase()} record on ${log.date} for "${historySubject.subjectName}"?`
    );
    if (!confirmed) return;

    try {
      await attendanceService.deleteSessionRecord(historySubject.id, historySubject, log.id);
      if (editingLogId === log.id) setEditingLogId(null);
    } catch (err) {
      setEditLogError(err.message || 'Failed to delete attendance record.');
    }
  };

  // Edit Subject Metadata Handler
  const handleEditSubject = async (e) => {
    e.preventDefault();
    if (!editSubjectData) return;
    setEditError('');

    const trimmedName = editSubjectData.subjectName.trim();
    if (!trimmedName) {
      setEditError('Subject Name is required.');
      return;
    }

    const liveSub = subjects.find((s) => s.id === editSubjectData.id) || editSubjectData;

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

      const updates = {
        subjectName: trimmedName,
        subjectCode: editSubjectData.subjectCode || '',
        facultyName: editSubjectData.facultyName || '',
        plannedClasses: Math.max(0, parseInt(editSubjectData.plannedClasses, 10) || 0)
      };

      // Only update baseline counts if the subject actually had legacy baseline counts displayed/edited
      if (liveSub.baselineAttended > 0 || liveSub.baselineMissed > 0) {
        updates.baselineAttended = Math.max(0, parseInt(editSubjectData.baselineAttended, 10) || 0);
        updates.baselineMissed = Math.max(0, parseInt(editSubjectData.baselineMissed, 10) || 0);
      }

      await attendanceService.updateSubject(editSubjectData.id, liveSub, updates);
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
            Record Present and Absent sessions accurately. Unmarked classes are never counted as missed.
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

      {/* Four Attendance Dashboard Cards with Clear Explanations */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Classes Held */}
        <div className="p-5 bg-white rounded-3xl border border-[#E4DBFC] shadow-soft flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">Total Classes Held</p>
            <p className="text-3xl font-extrabold text-[#241B3D] mt-2">{overall.totalClasses}</p>
          </div>
          <p className="text-[11px] text-[#756B8A] mt-2 leading-relaxed">
            {overall.hasRecords
              ? `Sum of ${overall.attendedClasses} Present + ${overall.missedClasses} Absent recorded sessions. Unmarked classes are excluded.`
              : '0 recorded classes. Only sessions explicitly marked Present or Absent are counted.'}
          </p>
        </div>

        {/* Card 2: Classes Attended */}
        <div className="p-5 bg-white rounded-3xl border border-[#E4DBFC] shadow-soft flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Classes Attended</p>
            <p className="text-3xl font-extrabold text-emerald-600 mt-2">{overall.attendedClasses}</p>
          </div>
          <p className="text-[11px] text-[#756B8A] mt-2 leading-relaxed">
            {overall.hasRecords
              ? 'Total sessions explicitly marked as Present across your registered subjects.'
              : 'No Present sessions recorded yet.'}
          </p>
        </div>

        {/* Card 3: Classes Missed */}
        <div className="p-5 bg-white rounded-3xl border border-[#E4DBFC] shadow-soft flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-rose-700 uppercase tracking-wider">Classes Missed</p>
            <p className="text-3xl font-extrabold text-rose-600 mt-2">{overall.missedClasses}</p>
          </div>
          <p className="text-[11px] text-[#756B8A] mt-2 leading-relaxed">
            {overall.hasRecords
              ? 'Total sessions explicitly marked as Absent. Unrecorded sessions are never added here.'
              : 'No Absent sessions recorded yet.'}
          </p>
        </div>

        {/* Card 4: Overall Attendance Percentage */}
        <div className="p-5 bg-white rounded-3xl border border-[#E4DBFC] shadow-soft flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">Overall Attendance</p>
            <div className="flex items-baseline gap-2 mt-2 flex-wrap">
              <span
                className={`text-3xl font-extrabold ${
                  !overall.hasRecords
                    ? 'text-[#241B3D]'
                    : overall.isSafe
                      ? 'text-emerald-600'
                      : 'text-rose-600'
                }`}
              >
                {overall.hasRecords ? `${overall.percentage}%` : '—'}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  !overall.hasRecords
                    ? 'bg-[#F1EDFF] text-[#6C4CE3]'
                    : overall.isSafe
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {!overall.hasRecords ? 'No records' : overall.isSafe ? 'Safe (≥ 75%)' : 'Below 75%'}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-[#756B8A] mt-2 leading-relaxed">
            {!overall.hasRecords
              ? 'No attendance records yet. Mark your first session below to calculate your percentage.'
              : overall.isSafe
                ? `Safe above the 75% minimum (${overall.attendedClasses} ÷ ${overall.totalClasses} × 100).`
                : `Below 75%. Attend ${overall.classesToReach75} more consecutive class${overall.classesToReach75 === 1 ? '' : 'es'} to reach 75%.`}
          </p>
        </div>
      </div>

      {/* Shortage Warning ONLY when actual recorded attendance is below 75% */}
      {overall.hasRecords && overall.isBelowThreshold && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-sm">Attendance Shortage Warning (&lt; 75%)</p>
            <p className="mt-0.5 leading-relaxed">
              Your recorded overall attendance is <strong>{overall.percentage}%</strong> ({overall.attendedClasses} attended out of {overall.totalClasses} held), which is below the 75% requirement. You need to attend the next{' '}
              <strong>
                {overall.classesToReach75} consecutive class{overall.classesToReach75 === 1 ? '' : 'es'}
              </strong>{' '}
              to bring your overall attendance back to at least 75%.
            </p>
          </div>
        </div>
      )}

      {/* Easy Attendance Marking Interface (Inline Card) */}
      {subjects.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-[#E4DBFC] shadow-soft">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3]">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#241B3D]">Mark Attendance</h2>
              <p className="text-xs text-[#756B8A]">
                Select a registered subject, pick the date, mark Present or Absent, and save. Duplicate entries for the same date are prevented.
              </p>
            </div>
          </div>

          <form onSubmit={handleQuickMarkSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Subject *
                </label>
                <select
                  value={quickSubjectId}
                  onChange={(e) => {
                    setQuickSubjectId(e.target.value);
                    setQuickError('');
                    setQuickSuccess('');
                  }}
                  className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 bg-white text-[#241B3D] focus:outline-none focus:ring-2 focus:ring-[#6C4CE3]"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.subjectName} {sub.subjectCode ? `(${sub.subjectCode})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Class Date *
                </label>
                <input
                  type="date"
                  required
                  value={quickDate}
                  onChange={(e) => {
                    setQuickDate(e.target.value);
                    setQuickError('');
                    setQuickSuccess('');
                  }}
                  className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 bg-white text-[#241B3D] focus:outline-none focus:ring-2 focus:ring-[#6C4CE3]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Status *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickStatus('present')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      quickStatus === 'present'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-[#241B3D] border-[#E4DBFC] hover:bg-[#F8F6FF]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Present</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickStatus('absent')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      quickStatus === 'absent'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-white text-[#241B3D] border-[#E4DBFC] hover:bg-[#F8F6FF]'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Absent</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Topic or remark"
                  value={quickNotes}
                  onChange={(e) => setQuickNotes(e.target.value)}
                  className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 bg-white text-[#241B3D] focus:outline-none focus:ring-2 focus:ring-[#6C4CE3]"
                />
              </div>
            </div>

            {quickDuplicate && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <span>
                    Attendance is already recorded for this subject on <strong>{quickDate}</strong> as{' '}
                    <strong className="uppercase">{quickDuplicate.status}</strong>. Duplicate records are prevented.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openEditRecordInHistory(quickSubjectId, quickDuplicate)}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs self-start sm:self-center flex-shrink-0"
                >
                  Edit Existing Record
                </button>
              </div>
            )}

            {quickError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{quickError}</span>
              </div>
            )}

            {quickSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{quickSuccess}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={quickLoading || Boolean(quickDuplicate)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs shadow-md shadow-[#6C4CE3]/20 transition-all disabled:opacity-50"
              >
                {quickLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Save Attendance</span>
              </button>
            </div>
          </form>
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
              Individual recorded statistics for every registered subject. Click History to edit or delete specific dated records.
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#F1EDFF] text-[#6C4CE3]">
            {subjects.length} Course{subjects.length === 1 ? '' : 's'} Created
          </span>
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-xs text-[#756B8A]">
            <Loader2 className="w-7 h-7 text-[#6C4CE3] animate-spin" />
            <span>Loading user subjects...</span>
          </div>
        ) : subjects.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F1EDFF] text-[11px] font-bold text-[#756B8A] uppercase tracking-wider bg-[#F8F6FF]/60">
                  <th className="py-3 px-4 rounded-l-xl">Subject & Faculty</th>
                  <th className="py-3 px-3">Subject Code</th>
                  <th className="py-3 px-3">Total Held</th>
                  <th className="py-3 px-3">Attended</th>
                  <th className="py-3 px-3">Missed</th>
                  <th className="py-3 px-3">Attendance %</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDFF] text-xs font-medium text-[#241B3D]">
                {subjects.map((sub) => {
                  const stats = attendanceService.computeSubjectStats(sub);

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
                          {stats.plannedClasses > 0 && (
                            <span className="text-[10px] font-normal text-[#756B8A] mt-0.5">
                              Planned semester classes: {stats.plannedClasses} (not counted)
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Subject Code */}
                      <td className="py-4 px-3 font-mono font-semibold text-[#6C4CE3]">
                        {sub.subjectCode || '—'}
                      </td>

                      {/* Total Classes Held */}
                      <td className="py-4 px-3 font-semibold text-[#241B3D]">
                        {stats.totalClasses}
                      </td>

                      {/* Classes Attended */}
                      <td className="py-4 px-3 font-semibold text-emerald-600">
                        {stats.attendedClasses}
                      </td>

                      {/* Classes Missed */}
                      <td className="py-4 px-3 font-semibold text-rose-600">
                        {stats.missedClasses}
                      </td>

                      {/* Attendance Percentage */}
                      <td className="py-4 px-3">
                        {stats.hasRecords ? (
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-extrabold text-sm ${
                                stats.isSafe ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {stats.percentage}%
                            </span>
                            <div className="w-16 bg-[#F1EDFF] rounded-full h-1.5 overflow-hidden hidden sm:block">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  stats.isSafe ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                                style={{ width: `${Math.min(100, stats.percentage)}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-[#756B8A] font-medium">—</span>
                        )}
                      </td>

                      {/* Status Badge */}
                      <td className="py-4 px-3">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                              !stats.hasRecords
                                ? 'bg-[#F1EDFF] text-[#6C4CE3]'
                                : stats.isSafe
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {!stats.hasRecords ? (
                              'No records yet'
                            ) : stats.isSafe ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Safe</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-3 h-3" />
                                <span>Below 75%</span>
                              </>
                            )}
                          </span>
                          {stats.isBelowThreshold && (
                            <span className="text-[10px] text-rose-600 font-semibold whitespace-nowrap">
                              Attend {stats.classesToReach75} more for 75%
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSubject(sub);
                              setMarkDate(todayStr);
                              setMarkStatus('present');
                              setMarkNotes('');
                              setMarkError('');
                              setShowMarkModal(true);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1 hover:scale-105"
                            title="Mark attendance for this subject"
                          >
                            <CalendarCheck className="w-3.5 h-3.5" />
                            <span>Mark</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setHistorySubjectId(sub.id);
                              setEditingLogId(null);
                              setEditLogError('');
                              setShowHistoryModal(true);
                            }}
                            className="p-1.5 text-[#756B8A] hover:text-[#6C4CE3] hover:bg-[#F1EDFF] rounded-lg transition-colors"
                            title="View and edit attendance records"
                          >
                            <History className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditError('');
                              setEditSubjectData({
                                id: sub.id,
                                subjectName: sub.subjectName,
                                subjectCode: sub.subjectCode || '',
                                facultyName: sub.facultyName || '',
                                plannedClasses: stats.plannedClasses || '',
                                baselineAttended: stats.baselineAttended,
                                baselineMissed: stats.baselineMissed
                              });
                              setShowEditModal(true);
                            }}
                            className="p-1.5 text-[#756B8A] hover:text-[#6C4CE3] hover:bg-[#F1EDFF] rounded-lg transition-colors"
                            title="Edit subject details"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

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
          <EmptyState
            title="No subjects added yet"
            message="Add your first subject to start recording class attendance, predicting shortages, and generating reports."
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Subject Code (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. CS501"
                value={newSubject.subjectCode}
                onChange={(e) =>
                  setNewSubject({ ...newSubject, subjectCode: e.target.value.toUpperCase() })
                }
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

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Expected Semester Classes (Optional)
            </label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 45"
              value={newSubject.plannedClasses}
              onChange={(e) => setNewSubject({ ...newSubject, plannedClasses: e.target.value })}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
            />
            <p className="text-[11px] text-[#756B8A] mt-1">
              Informational only — NOT counted as held or missed. Attendance calculations use only sessions you explicitly mark Present or Absent.
            </p>
          </div>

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
      {/* MODAL 2: MARK ATTENDANCE (PER-SUBJECT)                                    */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showMarkModal}
        onClose={() => setShowMarkModal(false)}
        title={`Mark Attendance: ${selectedSubject?.subjectName || ''}`}
      >
        <form onSubmit={handleMarkAttendance} className="space-y-4">
          {markError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{markError}</span>
            </div>
          )}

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
              Class Date *
            </label>
            <input
              type="date"
              required
              value={markDate}
              onChange={(e) => {
                setMarkDate(e.target.value);
                setMarkError('');
              }}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
            />
          </div>

          {markDuplicate && selectedSubject && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs space-y-2">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>
                  A record already exists for <strong>{markDate}</strong> (marked{' '}
                  <strong className="uppercase">{markDuplicate.status}</strong>). Duplicate records for the same date are prevented.
                </span>
              </div>
              <button
                type="button"
                onClick={() => openEditRecordInHistory(selectedSubject.id, markDuplicate)}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
              >
                Edit Existing Record
              </button>
            </div>
          )}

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
              disabled={markLoading || Boolean(markDuplicate)}
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-md shadow-[#6C4CE3]/20 flex items-center gap-1.5 disabled:opacity-50"
            >
              {markLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Attendance</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 3: ATTENDANCE HISTORY & EDIT EXISTING RECORDS                       */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showHistoryModal}
        onClose={() => {
          setShowHistoryModal(false);
          setEditingLogId(null);
          setEditLogError('');
        }}
        title={`Attendance Records: ${historySubject?.subjectName || ''}`}
        maxWidth="max-w-xl"
      >
        {historySubject && (() => {
          const stats = attendanceService.computeSubjectStats(historySubject);
          return (
            <div className="space-y-4">
              <div className="p-3.5 bg-[#F8F6FF] rounded-2xl border border-[#E4DBFC] flex flex-wrap items-center justify-between gap-2 text-xs text-[#241B3D]">
                <span>Held: <strong>{stats.totalClasses}</strong></span>
                <span>Attended: <strong className="text-emerald-700">{stats.attendedClasses}</strong></span>
                <span>Missed: <strong className="text-rose-700">{stats.missedClasses}</strong></span>
                <span>
                  Percentage:{' '}
                  <strong className={stats.hasRecords ? (stats.isSafe ? 'text-emerald-700' : 'text-rose-700') : 'text-[#6C4CE3]'}>
                    {stats.hasRecords ? `${stats.percentage}%` : 'No records yet'}
                  </strong>
                </span>
              </div>

              {(stats.baselineAttended > 0 || stats.baselineMissed > 0) && (
                <div className="p-2.5 bg-[#F1EDFF]/70 rounded-xl border border-[#E4DBFC] text-[11px] text-[#756B8A]">
                  Includes preserved prior summary counts: <strong>{stats.baselineAttended} attended</strong>,{' '}
                  <strong>{stats.baselineMissed} missed</strong> (adjustable via Edit Course Details).
                </div>
              )}

              {editLogError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                  <span>{editLogError}</span>
                </div>
              )}

              {stats.history.length > 0 ? (
                <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
                  {stats.history.map((h) => {
                    const isEditing = editingLogId === h.id;
                    if (isEditing) {
                      return (
                        <form
                          key={h.id}
                          onSubmit={handleSaveEditedLog}
                          className="p-3.5 rounded-2xl border-2 border-[#6C4CE3] bg-[#F8F6FF] space-y-3 text-xs"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block font-bold text-[#241B3D] mb-1">Date</label>
                              <input
                                type="date"
                                required
                                value={editLogForm.date}
                                onChange={(e) => setEditLogForm({ ...editLogForm, date: e.target.value })}
                                className="w-full rounded-lg border border-[#E4DBFC] px-2.5 py-1.5 bg-white text-[#241B3D] focus:outline-none focus:ring-2 focus:ring-[#6C4CE3]"
                              />
                            </div>
                            <div>
                              <label className="block font-bold text-[#241B3D] mb-1">Status</label>
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditLogForm({ ...editLogForm, status: 'present' })}
                                  className={`py-1.5 rounded-lg border font-bold ${
                                    editLogForm.status === 'present'
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-white text-[#241B3D] border-[#E4DBFC]'
                                  }`}
                                >
                                  Present
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditLogForm({ ...editLogForm, status: 'absent' })}
                                  className={`py-1.5 rounded-lg border font-bold ${
                                    editLogForm.status === 'absent'
                                      ? 'bg-rose-600 text-white border-rose-600'
                                      : 'bg-white text-[#241B3D] border-[#E4DBFC]'
                                  }`}
                                >
                                  Absent
                                </button>
                              </div>
                            </div>
                          </div>
                          <div>
                            <label className="block font-bold text-[#241B3D] mb-1">Note</label>
                            <input
                              type="text"
                              placeholder="Optional topic or note"
                              value={editLogForm.notes}
                              onChange={(e) => setEditLogForm({ ...editLogForm, notes: e.target.value })}
                              className="w-full rounded-lg border border-[#E4DBFC] px-2.5 py-1.5 bg-white text-[#241B3D] focus:outline-none focus:ring-2 focus:ring-[#6C4CE3]"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLogId(null);
                                setEditLogError('');
                              }}
                              className="px-3 py-1.5 rounded-lg text-[#756B8A] hover:bg-[#F1EDFF] font-bold"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={editLogLoading}
                              className="px-3 py-1.5 rounded-lg bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold flex items-center gap-1 disabled:opacity-50"
                            >
                              {editLogLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                              <span>Save</span>
                            </button>
                          </div>
                        </form>
                      );
                    }

                    return (
                      <div
                        key={h.id}
                        className="p-3 rounded-2xl border border-[#E4DBFC] flex items-center justify-between gap-2 text-xs bg-white"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {h.status === 'present' ? (
                            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700 flex-shrink-0">
                              <CheckCircle2 className="w-4 h-4" />
                            </span>
                          ) : (
                            <span className="p-1.5 rounded-lg bg-rose-100 text-rose-700 flex-shrink-0">
                              <XCircle className="w-4 h-4" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-[#241B3D] capitalize flex items-center gap-2">
                              {h.status}
                              <span className="text-[#756B8A] font-mono text-[11px] font-normal">{h.date}</span>
                            </p>
                            {h.notes && <p className="text-[#756B8A] text-[11px] truncate">{h.notes}</p>}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLogId(h.id);
                              setEditLogForm({
                                date: h.date,
                                status: h.status,
                                notes: h.notes || ''
                              });
                              setEditLogError('');
                            }}
                            className="p-1.5 text-[#756B8A] hover:text-[#6C4CE3] hover:bg-[#F1EDFF] rounded-lg transition-colors"
                            title="Edit this attendance record"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLog(h)}
                            className="p-1.5 text-[#756B8A] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete this attendance record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-[#756B8A]">
                  No attendance records yet for this subject. Use the Mark Attendance form to record your first class.
                </div>
              )}

              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={() => {
                    setShowHistoryModal(false);
                    setEditingLogId(null);
                  }}
                  className="px-4 py-2 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
                >
                  Close
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 4: EDIT SUBJECT DETAILS                                             */}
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
                  onChange={(e) =>
                    setEditSubjectData({
                      ...editSubjectData,
                      subjectCode: e.target.value.toUpperCase()
                    })
                  }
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

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Expected Semester Classes (Optional)
              </label>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={editSubjectData.plannedClasses}
                onChange={(e) =>
                  setEditSubjectData({
                    ...editSubjectData,
                    plannedClasses: e.target.value
                  })
                }
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
              />
              <p className="text-[11px] text-[#756B8A] mt-1">
                Informational only. To modify individual Present or Absent records, use the History icon on the course row.
              </p>
            </div>

            {(editSubjectData.baselineAttended > 0 || editSubjectData.baselineMissed > 0) && (
              <div className="p-3.5 rounded-2xl bg-[#F8F6FF] border border-[#E4DBFC] space-y-3">
                <p className="text-[11px] font-bold text-[#241B3D] uppercase tracking-wider">
                  Preserved Prior Summary Counts
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-emerald-700 mb-1">
                      Prior Attended
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editSubjectData.baselineAttended}
                      onChange={(e) =>
                        setEditSubjectData({
                          ...editSubjectData,
                          baselineAttended: Math.max(0, parseInt(e.target.value, 10) || 0)
                        })
                      }
                      className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2 bg-white text-[#241B3D]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-rose-700 mb-1">
                      Prior Missed
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editSubjectData.baselineMissed}
                      onChange={(e) =>
                        setEditSubjectData({
                          ...editSubjectData,
                          baselineMissed: Math.max(0, parseInt(e.target.value, 10) || 0)
                        })
                      }
                      className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2 bg-white text-[#241B3D]"
                    />
                  </div>
                </div>
              </div>
            )}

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
