import { dbWrapper } from './firebase';
import { getLocalDateStr } from '../utils/dateUtils';

const ATTENDANCE_COLLECTION = 'attendance';

/**
 * Normalizes a date string to YYYY-MM-DD when possible (local timezone safe).
 */
const normalizeDate = (dateStr) => {
  if (!dateStr) return getLocalDateStr();
  return String(dateStr).trim().split('T')[0];
};

/**
 * Sanitizes and sorts history entries (newest date first, then newest timestamp).
 */
const sortHistory = (history = []) => {
  return [...history].sort((a, b) => {
    const dateA = normalizeDate(a?.date || a?.timestamp);
    const dateB = normalizeDate(b?.date || b?.timestamp);
    if (dateA !== dateB) return dateB.localeCompare(dateA);
    return new Date(b?.timestamp || 0) - new Date(a?.timestamp || 0);
  });
};

/**
 * Exact integer math for 75% threshold calculations.
 * Threshold condition: attended / total >= 3/4  <=>  4 * attended >= 3 * total
 */
const computeThresholdMetrics = (attended, total) => {
  const safeAttended = Math.max(0, Math.floor(Number(attended) || 0));
  const safeTotal = Math.max(0, Math.floor(Number(total) || 0));

  if (safeTotal === 0) {
    return {
      isBelowThreshold: false,
      isSafe: false,
      classesToReach75: 0,
      classesCanMiss: 0
    };
  }

  const meets75 = 4 * safeAttended >= 3 * safeTotal;
  if (!meets75) {
    // Smallest whole number X such that (attended + X) / (total + X) >= 0.75
    // => 4*(attended + X) >= 3*(total + X) => X >= 3*total - 4*attended
    const classesToReach75 = Math.max(1, 3 * safeTotal - 4 * safeAttended);
    return {
      isBelowThreshold: true,
      isSafe: false,
      classesToReach75,
      classesCanMiss: 0
    };
  }

  // Largest whole number Y such that attended / (total + Y) >= 0.75
  // => 4*attended >= 3*(total + Y) => Y <= floor((4*attended - 3*total) / 3)
  const classesCanMiss = Math.max(0, Math.floor((4 * safeAttended - 3 * safeTotal) / 3));
  return {
    isBelowThreshold: false,
    isSafe: true,
    classesToReach75: 0,
    classesCanMiss
  };
};

/**
 * Computes accurate attendance counts strictly from explicitly recorded Present/Absent sessions
 * (plus any explicitly preserved genuine baseline counts from prior data).
 *
 * Unrecorded / planned semester classes are NEVER counted as missed or total held.
 */
const computeSubjectStats = (subject = {}) => {
  const rawHistory = Array.isArray(subject.history) ? subject.history : [];
  const validHistory = rawHistory.filter(
    (entry) => entry && (entry.status === 'present' || entry.status === 'absent')
  );

  const presentFromHistory = validHistory.filter((h) => h.status === 'present').length;
  const absentFromHistory = validHistory.filter((h) => h.status === 'absent').length;

  let baselineAttended = 0;
  let baselineMissed = 0;
  let needsMigration = false;
  let plannedClasses = Number(subject.plannedClasses);
  if (!Number.isFinite(plannedClasses) || plannedClasses < 0) {
    plannedClasses = 0;
  }

  const storedTotal = Math.max(0, Math.floor(Number(subject.totalClasses) || 0));
  const storedAttended = Math.max(0, Math.floor(Number(subject.attendedClasses) || 0));
  const storedMissed = Math.max(
    0,
    subject.missedClasses !== undefined && subject.missedClasses !== null
      ? Math.floor(Number(subject.missedClasses) || 0)
      : Math.max(0, storedTotal - storedAttended)
  );

  if (subject.calculationVersion === 2 || subject.hasExplicitBaseline === true) {
    baselineAttended = Math.max(0, Math.floor(Number(subject.baselineAttended) || 0));
    baselineMissed = Math.max(0, Math.floor(Number(subject.baselineMissed) || 0));
  } else {
    // Legacy record handling (non-destructive migration):
    // Case 1: User had entered planned totalClasses (e.g. 45) and 0 attendedClasses,
    // with NO recorded absent sessions in history. That old app bug treated unrecorded classes as absent.
    const extraStoredAttended = Math.max(0, storedAttended - presentFromHistory);
    const extraStoredAbsent = Math.max(0, storedMissed - absentFromHistory);

    if (extraStoredAttended === 0 && extraStoredAbsent > 0) {
      // Unrecorded classes were falsely recorded as missed!
      // Preserve the number as informational `plannedClasses`, and set actual recorded baseline to 0.
      baselineAttended = 0;
      baselineMissed = 0;
      if (plannedClasses === 0 && extraStoredAbsent > 0) {
        plannedClasses = extraStoredAbsent;
      }
      needsMigration = true;
    } else if (extraStoredAttended > 0) {
      // Genuine historical record where the user previously entered attended classes (and possibly missed)
      // Preserve valid prior data without deleting it.
      baselineAttended = extraStoredAttended;
      baselineMissed = extraStoredAbsent;
      needsMigration = true;
    } else if (validHistory.length === 0 && storedTotal === 0) {
      // Clean empty subject; just tag version when next touched
      baselineAttended = 0;
      baselineMissed = 0;
      if (subject.calculationVersion !== 2) {
        needsMigration = true;
      }
    }
  }

  const attendedClasses = baselineAttended + presentFromHistory;
  const missedClasses = baselineMissed + absentFromHistory;
  const totalClasses = attendedClasses + missedClasses;
  const hasRecords = totalClasses > 0;
  const percentage = hasRecords ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : null;

  const threshold = computeThresholdMetrics(attendedClasses, totalClasses);
  const status = !hasRecords ? 'no_records' : threshold.isSafe ? 'safe' : 'below_75';

  // Detect if stored fields diverge from the strictly computed values
  const storedPercentage =
    subject.percentage === null || subject.percentage === undefined
      ? null
      : Number(subject.percentage);

  if (
    storedTotal !== totalClasses ||
    storedAttended !== attendedClasses ||
    storedMissed !== missedClasses ||
    (hasRecords ? storedPercentage !== percentage : storedPercentage !== null)
  ) {
    needsMigration = true;
  }

  return {
    totalClasses,
    attendedClasses,
    missedClasses,
    baselineAttended,
    baselineMissed,
    presentFromHistory,
    absentFromHistory,
    plannedClasses,
    hasRecords,
    percentage,
    status,
    isSafe: threshold.isSafe,
    isBelowThreshold: threshold.isBelowThreshold,
    classesToReach75: threshold.classesToReach75,
    classesCanMiss: threshold.classesCanMiss,
    history: sortHistory(validHistory),
    needsMigration
  };
};

/**
 * Computes aggregate attendance across all subjects strictly from recorded Present/Absent sessions.
 */
const computeOverallStats = (subjects = []) => {
  let totalClasses = 0;
  let attendedClasses = 0;
  let missedClasses = 0;

  for (const subject of subjects || []) {
    const stats = computeSubjectStats(subject);
    totalClasses += stats.totalClasses;
    attendedClasses += stats.attendedClasses;
    missedClasses += stats.missedClasses;
  }

  const hasRecords = totalClasses > 0;
  const percentage = hasRecords ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : null;
  const threshold = computeThresholdMetrics(attendedClasses, totalClasses);

  return {
    totalClasses,
    attendedClasses,
    missedClasses,
    hasRecords,
    percentage,
    status: !hasRecords ? 'no_records' : threshold.isSafe ? 'safe' : 'below_75',
    isSafe: threshold.isSafe,
    isBelowThreshold: threshold.isBelowThreshold,
    classesToReach75: threshold.classesToReach75,
    classesCanMiss: threshold.classesCanMiss
  };
};

/**
 * Attaches computed stats to a subject document while preserving all original fields.
 */
const enrichSubject = (subject) => {
  const stats = computeSubjectStats(subject);
  return {
    ...subject,
    ...stats
  };
};

export const attendanceService = {
  computeSubjectStats,
  computeOverallStats,
  computeThresholdMetrics,
  enrichSubject,
  normalizeDate,
  sortHistory,

  // Fetch subject attendance for a student (normalized with strict Present+Absent math)
  getAttendance: async (userId) => {
    const items = await dbWrapper.getItems(ATTENDANCE_COLLECTION, [
      { field: 'userId', op: '==', value: userId }
    ]);
    return items.map(enrichSubject);
  },

  // Subscribe to real-time attendance records (auto-normalizes and safely migrates legacy records)
  subscribeAttendance: (userId, callback) => {
    const migratedIds = new Set();

    return dbWrapper.onDataChange(
      ATTENDANCE_COLLECTION,
      [{ field: 'userId', op: '==', value: userId }],
      (items) => {
        const enriched = items.map((item) => {
          const stats = computeSubjectStats(item);
          if (stats.needsMigration && item.id && !migratedIds.has(item.id)) {
            migratedIds.add(item.id);
            dbWrapper
              .updateItem(ATTENDANCE_COLLECTION, item.id, {
                totalClasses: stats.totalClasses,
                attendedClasses: stats.attendedClasses,
                missedClasses: stats.missedClasses,
                percentage: stats.percentage,
                baselineAttended: stats.baselineAttended,
                baselineMissed: stats.baselineMissed,
                plannedClasses: stats.plannedClasses,
                hasExplicitBaseline: true,
                calculationVersion: 2
              })
              .catch((err) => {
                migratedIds.delete(item.id);
                console.warn('Attendance migration retry deferred:', err);
              });
          }
          return { ...item, ...stats };
        });
        callback(enriched);
      }
    );
  },

  // Check for duplicate subject (by name or code, case-insensitive)
  checkDuplicateSubject: async (userId, subjectName, subjectCode = '', excludeId = null) => {
    const subjects = await attendanceService.getAttendance(userId);
    const normName = subjectName.trim().toLowerCase();
    const normCode = subjectCode ? subjectCode.trim().toLowerCase() : '';

    return subjects.some((s) => {
      if (excludeId && s.id === excludeId) return false;
      const sameName = s.subjectName && s.subjectName.trim().toLowerCase() === normName;
      const sameCode = normCode && s.subjectCode && s.subjectCode.trim().toLowerCase() === normCode;
      return sameName || sameCode;
    });
  },

  // Add a new user-created subject.
  // Never counts unrecorded/planned classes as total held or missed.
  addSubject: async (
    userId,
    { subjectName, subjectCode = '', facultyName = '', plannedClasses = 0 }
  ) => {
    const planned = Math.max(0, Math.floor(Number(plannedClasses) || 0));

    const newRecord = {
      userId,
      subjectName: subjectName.trim(),
      subjectCode: subjectCode ? subjectCode.trim().toUpperCase() : '',
      facultyName: facultyName ? facultyName.trim() : '',
      plannedClasses: planned, // Informational only (expected classes in semester)
      baselineAttended: 0,
      baselineMissed: 0,
      totalClasses: 0,
      attendedClasses: 0,
      missedClasses: 0,
      percentage: null, // No attendance recorded yet
      history: [], // Explicit session logs: [{ id, date, status: 'present'|'absent', notes, timestamp }]
      hasExplicitBaseline: true,
      calculationVersion: 2
    };

    return await dbWrapper.addItem(ATTENDANCE_COLLECTION, newRecord);
  },

  // Find an existing attendance log for a subject on a specific date
  findSessionByDate: (subjectData, date, excludeLogId = null) => {
    const targetDate = normalizeDate(date);
    const history = Array.isArray(subjectData?.history) ? subjectData.history : [];
    return (
      history.find(
        (entry) =>
          entry &&
          entry.id !== excludeLogId &&
          normalizeDate(entry.date) === targetDate
      ) || null
    );
  },

  // Persist recalculated totals from subject's baseline + explicit session history
  _persistRecalculatedHistory: async (subjectId, subjectData, updatedHistory) => {
    const currentStats = computeSubjectStats(subjectData);
    const sorted = sortHistory(updatedHistory);
    const presentCount = sorted.filter((h) => h.status === 'present').length;
    const absentCount = sorted.filter((h) => h.status === 'absent').length;

    const attendedClasses = currentStats.baselineAttended + presentCount;
    const missedClasses = currentStats.baselineMissed + absentCount;
    const totalClasses = attendedClasses + missedClasses;
    const percentage =
      totalClasses > 0 ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : null;

    const updates = {
      baselineAttended: currentStats.baselineAttended,
      baselineMissed: currentStats.baselineMissed,
      plannedClasses: currentStats.plannedClasses,
      totalClasses,
      attendedClasses,
      missedClasses,
      percentage,
      history: sorted,
      hasExplicitBaseline: true,
      calculationVersion: 2
    };

    return await dbWrapper.updateItem(ATTENDANCE_COLLECTION, subjectId, updates);
  },

  // Mark attendance for a subject session (prevents duplicate date entries unless editing)
  markSession: async (
    subjectId,
    subjectData,
    status,
    date = getLocalDateStr(),
    notes = ''
  ) => {
    if (status !== 'present' && status !== 'absent') {
      throw new Error('Attendance status must be either Present or Absent.');
    }

    const normalizedDate = normalizeDate(date);
    const duplicate = attendanceService.findSessionByDate(subjectData, normalizedDate);
    if (duplicate) {
      const err = new Error(
        `Attendance for ${subjectData.subjectName} on ${normalizedDate} is already recorded as ${duplicate.status.toUpperCase()}. Please edit the existing record instead.`
      );
      err.code = 'DUPLICATE_DATE';
      err.existingRecord = duplicate;
      throw err;
    }

    const historyEntry = {
      id: 'log_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      date: normalizedDate,
      status, // 'present' or 'absent'
      notes: (notes || '').trim(),
      timestamp: new Date().toISOString()
    };

    const currentHistory = Array.isArray(subjectData.history) ? subjectData.history : [];
    const updatedHistory = [historyEntry, ...currentHistory];

    return await attendanceService._persistRecalculatedHistory(
      subjectId,
      subjectData,
      updatedHistory
    );
  },

  // Edit an existing attendance session record (status, date, notes)
  updateSessionRecord: async (subjectId, subjectData, logId, { status, date, notes = '' }) => {
    if (status !== 'present' && status !== 'absent') {
      throw new Error('Attendance status must be either Present or Absent.');
    }

    const normalizedDate = normalizeDate(date);
    const currentHistory = Array.isArray(subjectData.history) ? subjectData.history : [];
    const exists = currentHistory.some((h) => h.id === logId);
    if (!exists) {
      throw new Error('Attendance record not found.');
    }

    const duplicate = attendanceService.findSessionByDate(subjectData, normalizedDate, logId);
    if (duplicate) {
      const err = new Error(
        `Another attendance record already exists for ${subjectData.subjectName} on ${normalizedDate}.`
      );
      err.code = 'DUPLICATE_DATE';
      err.existingRecord = duplicate;
      throw err;
    }

    const updatedHistory = currentHistory.map((h) =>
      h.id === logId
        ? {
            ...h,
            date: normalizedDate,
            status,
            notes: (notes || '').trim(),
            updatedAt: new Date().toISOString()
          }
        : h
    );

    return await attendanceService._persistRecalculatedHistory(
      subjectId,
      subjectData,
      updatedHistory
    );
  },

  // Delete an existing attendance session record and recalculate totals
  deleteSessionRecord: async (subjectId, subjectData, logId) => {
    const currentHistory = Array.isArray(subjectData.history) ? subjectData.history : [];
    const updatedHistory = currentHistory.filter((h) => h.id !== logId);
    return await attendanceService._persistRecalculatedHistory(
      subjectId,
      subjectData,
      updatedHistory
    );
  },

  // Update subject metadata (never derives missed classes from unrecorded planned totals)
  updateSubject: async (subjectId, subjectData, updates) => {
    const currentStats = computeSubjectStats(subjectData);

    const plannedClasses =
      'plannedClasses' in updates
        ? Math.max(0, Math.floor(Number(updates.plannedClasses) || 0))
        : currentStats.plannedClasses;

    const baselineAttended =
      'baselineAttended' in updates
        ? Math.max(0, Math.floor(Number(updates.baselineAttended) || 0))
        : currentStats.baselineAttended;

    const baselineMissed =
      'baselineMissed' in updates
        ? Math.max(0, Math.floor(Number(updates.baselineMissed) || 0))
        : currentStats.baselineMissed;

    const attendedClasses = baselineAttended + currentStats.presentFromHistory;
    const missedClasses = baselineMissed + currentStats.absentFromHistory;
    const totalClasses = attendedClasses + missedClasses;
    const percentage =
      totalClasses > 0 ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : null;

    const finalUpdates = {
      subjectName:
        'subjectName' in updates ? updates.subjectName.trim() : subjectData.subjectName,
      subjectCode:
        'subjectCode' in updates
          ? (updates.subjectCode || '').trim().toUpperCase()
          : subjectData.subjectCode || '',
      facultyName:
        'facultyName' in updates
          ? (updates.facultyName || '').trim()
          : subjectData.facultyName || '',
      plannedClasses,
      baselineAttended,
      baselineMissed,
      totalClasses,
      attendedClasses,
      missedClasses,
      percentage,
      hasExplicitBaseline: true,
      calculationVersion: 2
    };

    return await dbWrapper.updateItem(ATTENDANCE_COLLECTION, subjectId, finalUpdates);
  },

  // Delete subject
  deleteSubject: async (subjectId) => {
    return await dbWrapper.deleteItem(ATTENDANCE_COLLECTION, subjectId);
  },

  /**
   * Predict future attendance based on actual saved attendance records.
   *
   * Attendance Percentage = (Classes Attended / Total Classes Held) × 100
   * Predicted Attendance = ((Currently Attended + Future Attended) / (Currently Held + Future Attended + Future Missed)) × 100
   * Required consecutive classes to reach 75% = smallest integer X >= 0 where (attended + X) / (total + X) >= 0.75
   */
  calculatePrediction: (currentAttended, currentTotal, plannedAttended = 0, plannedMissed = 0) => {
    const attended = Math.max(0, Math.floor(Number(currentAttended) || 0));
    const total = Math.max(0, Math.floor(Number(currentTotal) || 0));
    const addAttended = Math.max(0, Math.floor(Number(plannedAttended) || 0));
    const addMissed = Math.max(0, Math.floor(Number(plannedMissed) || 0));

    const projectedAttended = attended + addAttended;
    const projectedTotal = total + addAttended + addMissed;
    const projectedMissed = Math.max(0, projectedTotal - projectedAttended);

    const hasCurrentRecords = total > 0;
    const hasProjectedRecords = projectedTotal > 0;

    const currentPct = hasCurrentRecords
      ? Number(((attended / total) * 100).toFixed(1))
      : null;
    const projectedPct = hasProjectedRecords
      ? Number(((projectedAttended / projectedTotal) * 100).toFixed(1))
      : null;

    const currentThreshold = computeThresholdMetrics(attended, total);
    const projectedThreshold = computeThresholdMetrics(projectedAttended, projectedTotal);

    return {
      currentAttended: attended,
      currentTotal: total,
      currentMissed: Math.max(0, total - attended),
      hasCurrentRecords,
      currentPercentage: hasCurrentRecords ? currentPct.toFixed(1) : null,
      currentPercentageNum: currentPct,
      isCurrentSafe: currentThreshold.isSafe,
      isCurrentBelow75: currentThreshold.isBelowThreshold,
      currentClassesToReach75: currentThreshold.classesToReach75,
      currentClassesCanMiss: currentThreshold.classesCanMiss,

      futureAttended: addAttended,
      futureMissed: addMissed,

      hasProjectedRecords,
      projectedPercentage: hasProjectedRecords ? projectedPct.toFixed(1) : null,
      projectedPercentageNum: projectedPct,
      projectedAttended,
      projectedTotal,
      projectedMissed,
      meetsThreshold: projectedThreshold.isSafe,
      isProjectedBelow75: projectedThreshold.isBelowThreshold,
      classesToReach75: projectedThreshold.classesToReach75,
      classesCanBunk: projectedThreshold.classesCanMiss
    };
  }
};
