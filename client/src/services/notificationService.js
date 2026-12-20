import { dbWrapper } from './firebase';
import { attendanceService } from './attendanceService';

const NOTIFICATIONS_COLLECTION = 'notifications';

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
   * Sync and generate dynamic notifications based on student's actual current academic data
   */
  syncNotifications: async (userId, { attendanceList = [], assignmentsList = [], examsList = [], todayStudyMinutes = 0, dailyGoalHours = 3 }) => {
    const generated = [];
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    // 1. Low Attendance Alerts (< 75%) strictly from recorded Present + Absent sessions
    const activeAttendanceAlertRefs = new Set();
    attendanceList.forEach(subject => {
      const stats = attendanceService.computeSubjectStats(subject);
      if (stats.hasRecords && stats.isBelowThreshold) {
        activeAttendanceAlertRefs.add(subject.id);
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

    // 2. Assignment Reminders (Due tomorrow or overdue)
    assignmentsList.forEach(task => {
      if (task.completed || !task.dueDate) return;
      const due = new Date(task.dueDate);
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const dueNormalized = new Date(due.getFullYear(), due.getMonth(), due.getDate());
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
      const examDate = new Date(exam.examDate);
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const examNormalized = new Date(examDate.getFullYear(), examDate.getMonth(), examDate.getDate());
      const diffDays = Math.ceil((examNormalized - today) / (1000 * 60 * 60 * 24));

      if (diffDays >= 0 && diffDays <= 5) {
        generated.push({
          type: 'exam',
          title: `Exam in ${diffDays === 0 ? 'Today' : `${diffDays} days`}: ${exam.subjectName}`,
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

    // 4. Daily Study Reminder
    const goalMinutes = dailyGoalHours * 60;
    if (todayStudyMinutes < goalMinutes) {
      const leftMinutes = goalMinutes - todayStudyMinutes;
      const leftHours = (leftMinutes / 60).toFixed(1);
      generated.push({
        type: 'study',
        title: 'Daily Study Goal Reminder',
        message: `You're ${leftHours} hours away from completing your ${dailyGoalHours}-hour daily study goal today. Keep it up!`,
        urgency: 'low',
        referenceId: `study_${todayStr}`,
        createdAt: new Date().toISOString(),
        read: false
      });
    }

    // Merge generated notifications into DB and clear stale attendance alerts
    // (e.g. alerts generated before unrecorded classes were excluded or after recovery)
    const existing = await notificationService.getNotifications(userId);
    for (const old of existing) {
      if (old.type === 'attendance') {
        const matchingActive = generated.find(
          g => g.type === 'attendance' && g.referenceId === old.referenceId
        );
        if (!matchingActive || old.message !== matchingActive.message) {
          await dbWrapper.deleteItem(NOTIFICATIONS_COLLECTION, old.id);
        }
      }
    }

    const remaining = await notificationService.getNotifications(userId);
    for (const item of generated) {
      const alreadyExists = remaining.some(e => 
        e.title === item.title && 
        e.message === item.message
      );
      if (!alreadyExists) {
        await dbWrapper.addItem(NOTIFICATIONS_COLLECTION, { ...item, userId });
      }
    }

    return await notificationService.getNotifications(userId);
  }
};
