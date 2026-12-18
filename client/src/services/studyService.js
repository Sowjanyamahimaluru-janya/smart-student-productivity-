import { dbWrapper } from './firebase';

const STUDY_COLLECTION = 'studySessions';

export const studyService = {
  // Fetch all study sessions
  getSessions: async (userId) => {
    return await dbWrapper.getItems(STUDY_COLLECTION, [
      { field: 'userId', op: '==', value: userId }
    ]);
  },

  subscribeSessions: (userId, callback) => {
    return dbWrapper.onDataChange(
      STUDY_COLLECTION,
      [{ field: 'userId', op: '==', value: userId }],
      callback
    );
  },

  // Log session
  logSession: async (userId, { subject, durationMinutes, date = new Date().toISOString().split('T')[0], notes = '', type = 'stopwatch' }) => {
    const session = {
      userId,
      subject: subject ? subject.trim() : 'General Study',
      durationMinutes: Number(durationMinutes) || 0,
      date,
      notes: notes ? notes.trim() : '',
      type, // 'pomodoro' | 'stopwatch' | 'manual'
      createdAt: new Date().toISOString()
    };
    return await dbWrapper.addItem(STUDY_COLLECTION, session);
  },

  // Delete session
  deleteSession: async (sessionId) => {
    return await dbWrapper.deleteItem(STUDY_COLLECTION, sessionId);
  },

  // Calculate actual statistics from saved sessions
  calculateStats: (sessions = [], dailyGoalHours = 3) => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    // Calculate start of week (Monday)
    const dayOfWeek = (now.getDay() + 6) % 7; // Mon = 0, Sun = 6
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - dayOfWeek);
    startOfWeek.setHours(0, 0, 0, 0);

    // Calculate start of month
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let todayMinutes = 0;
    let weeklyMinutes = 0;
    let monthlyMinutes = 0;

    // Date map for streak calculation
    const sessionDateMap = new Set();

    sessions.forEach(s => {
      const minutes = Number(s.durationMinutes) || 0;
      const sDateStr = s.date || (s.createdAt ? s.createdAt.split('T')[0] : '');
      if (sDateStr) sessionDateMap.add(sDateStr);

      if (sDateStr === todayStr) {
        todayMinutes += minutes;
      }

      const sDateObj = new Date(sDateStr);
      if (sDateObj >= startOfWeek) {
        weeklyMinutes += minutes;
      }

      if (sDateObj >= startOfMonth) {
        monthlyMinutes += minutes;
      }
    });

    // Calculate streak (consecutive days with at least 1 study session)
    let streak = 0;
    let checkDate = new Date(now);

    // If no session today yet, check if there was one yesterday to maintain streak
    const hasToday = sessionDateMap.has(todayStr);
    if (!hasToday) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    while (true) {
      const dateStr = checkDate.toISOString().split('T')[0];
      if (sessionDateMap.has(dateStr)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    const dailyGoalMinutes = dailyGoalHours * 60;
    const todayProgressPct = Math.min(100, Math.round((todayMinutes / (dailyGoalMinutes || 1)) * 100));

    return {
      todayMinutes,
      todayHours: (todayMinutes / 60).toFixed(1),
      todayHoursExact: Math.floor(todayMinutes / 60),
      todayMinutesRemaining: todayMinutes % 60,
      weeklyMinutes,
      weeklyHours: (weeklyMinutes / 60).toFixed(1),
      monthlyMinutes,
      monthlyHours: (monthlyMinutes / 60).toFixed(1),
      streak,
      dailyGoalMinutes,
      dailyGoalHours,
      todayProgressPct
    };
  }
};
