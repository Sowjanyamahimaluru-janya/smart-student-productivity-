import { dbWrapper } from './firebase';
import { attendanceService } from './attendanceService';
import { getLocalDateStr, parseLocalDate, getLocalTodayStart } from '../utils/dateUtils';

const NOTIFICATIONS_COLLECTION = 'notifications';

// Per-user serialization queue so rapid Firestore snapshot ticks never create duplicate alerts
const syncLocks = new Map();

export const notificationService = {
  // Get stored notifications for user
  getNotifications: async (userId) => {
    return await dbWrapper.getItems(NOTIFICATIONS_COLLECTION, [
      { field: 'userId', op: '==', value: userId }
    ]);
  },

  subscribeNotifications: (userId, callback) => {
    return dbWrapper.onDataChange(
      NOTIFICATIONS_COLLECTION,
      [{ field: 'userId', op: '==', value: userId }],
      callback
    );
  },

  // Mark a notification as read
  markAsRead: async (notificationId) => {
    return await dbWrapper.updateItem(NOTIFICATIONS_COLLECTION, notificationId, { read: true });
  },

  // Mark all notifications as read
  markAllAsRead: async (notifications = []) => {
    for (const notif of notifications) {
      if (!notif.read) {
        await dbWrapper.updateItem(NOTIFICATIONS_COLLECTION, notif.id, { read: true });
      }
    }
  },

  // Delete notification
  deleteNotification: async (notificationId) => {
    return await dbWrapper.deleteItem(NOTIFICATIONS_COLLECTION, notificationId);
  },

  /**
   * Sync and generate dynamic notifications based on student's actual current academic data.
   * Serialized per userId to prevent duplicate alerts during concurrent updates.
   */
  syncNotifications: async (userId, payload) => {
    const prev = syncLocks.get(userId) || Promise.resolve();
    const run = prev.catch(() => {}).then(() => notificationService._runSync(userId, payload));
    syncLocks.set(userId, run);
    try {
      return await run;
    } finally {
      if (syncLocks.get(userId) === run) {
        syncLocks.delete(userId);
      }
    }
  },

  _runSync: async (userId, { attendanceList = [], assignmentsList = [], examsList = [], todayStudyMinutes = 0, dailyGoalHours = 3 }) => {
    const generated = [];
    const today = getLocalTodayStart();
    const todayStr = getLocalDateStr(today);
    const safeGoalHours = Math.max(1, Number(dailyGoalHours) || 3);

    // 1. Low Attendance Alerts (< 75%) strictly from recorded Present + Absent sessions
    attendanceList.forEach(subject => {
      const stats = attendanceService.computeSubjectStats(subject);
      if (stats.hasRecords && stats.isBelowThreshold) {
        generated.push({
          type: 'attendance',
          title: `Low Attendance: ${subject.subjectName}`,
          message: `Your recorded attendance is ${stats.percentage}% (${stats.attendedClasses}/${stats.totalClasses}). Attend the next ${stats.classesToReach75} consecutive class${stats.classesToReach75 > 1 ? 'es' : ''} to reach 75%.`,
          urgency: 'high',
          referenceId: subject.id,
          createdAt: new Date().toISOString(),
          read: false
        });
      }
    });

    // 2. Assignment Reminders (Due tomorrow, today, or overdue)
    assignmentsList.forEach(task => {
      if (task.completed || !task.dueDate) return;
      const dueNormalized = parseLocalDate(task.dueDate);
      if (!dueNormalized) return;
      const diffDays = Math.round((dueNormalized - today) / (1000 * 60 * 60 * 24));

      if (diffDays < 0) {
        generated.push({
          type: 'assignment',
          title: `Overdue: ${task.title}`,
          message: `The assignment for ${task.subject} was due ${Math.abs(diffDays)} day${Math.abs(diffDays) > 1 ? 's' : ''} ago.`,
          urgency: 'high',
          referenceId: task.id,
          createdAt: new Date().toISOString(),
          read: false
        });
      } else if (diffDays === 0 || diffDays === 1) {
        generated.push({
          type: 'assignment',
          title: `Due ${diffDays === 0 ? 'Today' : 'Tomorrow'}: ${task.title}`,
          message: `Assignment "${task.title}" (${task.subject}) is due ${diffDays === 0 ? 'today' : 'tomorrow'}! Make sure to submit on time.`,
          urgency: 'medium',
          referenceId: task.id,
          createdAt: new Date().toISOString(),
          read: false
        });
      }
    });

    // 3. Examination Reminders (within 5 days)
    examsList.forEach(exam => {
      if (!exam.examDate) return;
      const examNormalized = parseLocalDate(exam.examDate);
      if (!examNormalized) return;
      const diffDays = Math.round((examNormalized - today) / (1000 * 60 * 60 * 24));

      if (diffDays >= 0 && diffDays <= 5) {
        generated.push({
          type: 'exam',
          title: `Exam ${diffDays === 0 ? 'Today' : `in ${diffDays} day${diffDays > 1 ? 's' : ''}`}: ${exam.subjectName}`,
          message: diffDays === 0 
            ? `Your ${exam.subjectName} examination is today at ${exam.examTime || '10:00 AM'}. All the best!`
            : `Only ${diffDays} day${diffDays > 1 ? 's' : ''} left until your ${exam.subjectName} examination. Review your key topics.`,
          urgency: diffDays <= 2 ? 'high' : 'medium',
          referenceId: exam.id,
          createdAt: new Date().toISOString(),
          read: false
        });
      }
    });

    // 4. Daily Study Reminder (only when user has started tracking or has a goal to meet)
    const goalMinutes = safeGoalHours * 60;
    const hasAnyAcademicData =
      attendanceList.length > 0 || assignmentsList.length > 0 || examsList.length > 0 || todayStudyMinutes > 0;
    if (hasAnyAcademicData && todayStudyMinutes < goalMinutes) {
      const leftMinutes = goalMinutes - todayStudyMinutes;
      const leftHours = (leftMinutes / 60).toFixed(1);
      generated.push({
        type: 'study',
        title: 'Daily Study Goal Reminder',
        message: `You're ${leftHours} hours away from completing your ${safeGoalHours}-hour daily study goal today. Keep it up!`,
        urgency: 'low',
        referenceId: `study_${todayStr}`,
        createdAt: new Date().toISOString(),
        read: false
      });
    }

    // Reconcile existing notifications: remove stale/resolved alerts & duplicates
    const existing = await notificationService.getNotifications(userId);
    const dynamicTypes = new Set(['attendance', 'assignment', 'exam', 'study']);
    const keptByKey = new Map();

    for (const old of existing) {
      if (!dynamicTypes.has(old.type)) continue;
      const key = `${old.type}::${old.referenceId || old.title}`;
      const matchingActive = generated.find(
        g => `${g.type}::${g.referenceId || g.title}` === key
      );

      if (!matchingActive || old.title !== matchingActive.title || old.message !== matchingActive.message || keptByKey.has(key)) {
        await dbWrapper.deleteItem(NOTIFICATIONS_COLLECTION, old.id);
      } else {
        keptByKey.set(key, old);
      }
    }

    for (const item of generated) {
      const key = `${item.type}::${item.referenceId || item.title}`;
      if (!keptByKey.has(key)) {
        const added = await dbWrapper.addItem(NOTIFICATIONS_COLLECTION, { ...item, userId });
        keptByKey.set(key, added);
      }
    }

    return await notificationService.getNotifications(userId);
  }
};
