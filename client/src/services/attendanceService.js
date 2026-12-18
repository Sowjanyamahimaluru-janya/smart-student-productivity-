import { dbWrapper } from './firebase';

const ATTENDANCE_COLLECTION = 'attendance';

export const attendanceService = {
  // Listen or fetch subject attendance for a student
  getAttendance: async (userId) => {
    return await dbWrapper.getItems(ATTENDANCE_COLLECTION, [
      { field: 'userId', op: '==', value: userId }
    ]);
  },

  subscribeAttendance: (userId, callback) => {
    return dbWrapper.onDataChange(
      ATTENDANCE_COLLECTION,
      [{ field: 'userId', op: '==', value: userId }],
      callback
    );
  },

  // Check for duplicate subject (by name or code, case-insensitive)
  checkDuplicateSubject: async (userId, subjectName, subjectCode = '', excludeId = null) => {
    const subjects = await attendanceService.getAttendance(userId);
    const normName = subjectName.trim().toLowerCase();
    const normCode = subjectCode ? subjectCode.trim().toLowerCase() : '';

    return subjects.some(s => {
      if (excludeId && s.id === excludeId) return false;
      const sameName = s.subjectName && s.subjectName.trim().toLowerCase() === normName;
      const sameCode = normCode && s.subjectCode && s.subjectCode.trim().toLowerCase() === normCode;
      return sameName || sameCode;
    });
  },

  // Add a new user-created subject
  addSubject: async (userId, { subjectName, subjectCode = '', facultyName = '', totalClasses = 0, attendedClasses = 0 }) => {
    const total = Number(totalClasses) || 0;
    const attended = Number(attendedClasses) || 0;
    const missed = Math.max(0, total - attended);
    const percentage = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;

    const newRecord = {
      userId,
      subjectName: subjectName.trim(),
      subjectCode: subjectCode ? subjectCode.trim().toUpperCase() : '',
      facultyName: facultyName ? facultyName.trim() : '',
      totalClasses: total,
      attendedClasses: attended,
      missedClasses: missed,
      percentage,
      history: [] // Session logs: [{ id, date, status: 'present'|'absent', notes, timestamp }]
    };

    return await dbWrapper.addItem(ATTENDANCE_COLLECTION, newRecord);
  },

  // Mark attendance for a subject session
  markSession: async (subjectId, subjectData, status, date = new Date().toISOString().split('T')[0], notes = '') => {
    const isPresent = status === 'present';
    const newTotal = (Number(subjectData.totalClasses) || 0) + 1;
    const newAttended = (Number(subjectData.attendedClasses) || 0) + (isPresent ? 1 : 0);
    const newMissed = Math.max(0, newTotal - newAttended);
    const newPct = Number(((newAttended / newTotal) * 100).toFixed(1));

    const historyEntry = {
      id: 'log_' + Date.now().toString(36),
      date,
      status, // 'present' or 'absent'
      notes,
      timestamp: new Date().toISOString()
    };

    const currentHistory = Array.isArray(subjectData.history) ? subjectData.history : [];
    const updatedHistory = [historyEntry, ...currentHistory];

    const updates = {
      totalClasses: newTotal,
      attendedClasses: newAttended,
      missedClasses: newMissed,
      percentage: newPct,
      history: updatedHistory
    };

    return await dbWrapper.updateItem(ATTENDANCE_COLLECTION, subjectId, updates);
  },

  // Update subject details directly
  updateSubject: async (subjectId, updates) => {
    let finalUpdates = { ...updates };
    if ('totalClasses' in updates || 'attendedClasses' in updates) {
      const total = Number(updates.totalClasses) || 0;
      const attended = Number(updates.attendedClasses) || 0;
      finalUpdates.missedClasses = Math.max(0, total - attended);
      finalUpdates.percentage = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;
    }
    return await dbWrapper.updateItem(ATTENDANCE_COLLECTION, subjectId, finalUpdates);
  },

  // Delete subject
  deleteSubject: async (subjectId) => {
    return await dbWrapper.deleteItem(ATTENDANCE_COLLECTION, subjectId);
  },

  /**
   * Predict future attendance based on actual attendance records and simulated future classes.
   * Requirement:
   * "Calculate predictions using actual attendance records and total classes. Do not hardcode example percentages."
   * Formula:
   * predictedPct = ((attendedClasses + plannedAttended) / (totalClasses + plannedAttended + plannedMissed)) * 100
   */
  calculatePrediction: (currentAttended, currentTotal, plannedAttended = 0, plannedMissed = 0) => {
    const attended = Number(currentAttended) || 0;
    const total = Number(currentTotal) || 0;
    const addAttended = Number(plannedAttended) || 0;
    const addMissed = Number(plannedMissed) || 0;

    const projectedAttended = attended + addAttended;
    const projectedTotal = total + addAttended + addMissed;

    const currentPct = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;
    const projectedPct = projectedTotal > 0 ? Number(((projectedAttended / projectedTotal) * 100).toFixed(1)) : 0;

    // Calculate how many consecutive classes must be attended to reach 75%
    // (attended + X) / (total + X) >= 0.75
    // 0.25 * X >= 0.75 * total - attended
    // X >= 3 * total - 4 * attended
    let classesToReach75 = 0;
    if (total > 0 && currentPct < 75) {
      classesToReach75 = Math.max(1, Math.ceil(3 * total - 4 * attended));
    }

    // Calculate how many classes can be safely skipped while staying >= 75%
    // attended / (total + Y) >= 0.75 => Y <= (4 * attended - 3 * total) / 3
    let classesCanBunk = 0;
    if (total > 0 && currentPct >= 75) {
      classesCanBunk = Math.max(0, Math.floor((4 * attended - 3 * total) / 3));
    }

    return {
      currentPercentage: currentPct.toFixed(1),
      projectedPercentage: projectedPct,
      projectedAttended,
      projectedTotal,
      projectedMissed: Math.max(0, projectedTotal - projectedAttended),
      meetsThreshold: projectedPct >= 75,
      classesToReach75,
      classesCanBunk
    };
  }
};
