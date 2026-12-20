/**
 * Evaluates student state and generates alerts:
 * 1. Attendance Alert (< 75%)
 * 2. Assignment Reminder (Due tomorrow or overdue)
 * 3. Examination Reminder (Approaching within 5 days)
 * 4. Daily Study Reminder (Below daily goal)
 */
export function generateStudentNotifications({
  attendanceList = [],
  assignmentsList = [],
  examsList = [],
  studyTodayMinutes = 0,
  dailyGoalMinutes = 180
}) {
  const notifications = [];
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const parseDateOnly = (dateStr) => {
    if (!dateStr) return null;
    const raw = String(dateStr).trim().split('T')[0];
    const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  };

  // 1. Attendance Alerts strictly from recorded Present + Absent sessions
  attendanceList.forEach(subject => {
    const rawHistory = Array.isArray(subject.history) ? subject.history : [];
    const validHistory = rawHistory.filter(h => h && (h.status === 'present' || h.status === 'absent'));
    const presentFromHistory = validHistory.filter(h => h.status === 'present').length;
    const absentFromHistory = validHistory.filter(h => h.status === 'absent').length;

    let baselineAttended = 0;
    let baselineMissed = 0;
    if (subject.calculationVersion === 2 || subject.hasExplicitBaseline === true) {
      baselineAttended = Math.max(0, Math.floor(Number(subject.baselineAttended) || 0));
      baselineMissed = Math.max(0, Math.floor(Number(subject.baselineMissed) || 0));
    } else {
      const storedTotal = Math.max(0, Math.floor(Number(subject.totalClasses) || 0));
      const storedAttended = Math.max(0, Math.floor(Number(subject.attendedClasses) || 0));
      const storedMissed = Math.max(
        0,
        subject.missedClasses !== undefined && subject.missedClasses !== null
          ? Math.floor(Number(subject.missedClasses) || 0)
          : Math.max(0, storedTotal - storedAttended)
      );
      const extraAttended = Math.max(0, storedAttended - presentFromHistory);
      const extraMissed = Math.max(0, storedMissed - absentFromHistory);
      if (extraAttended > 0) {
        baselineAttended = extraAttended;
        baselineMissed = extraMissed;
      }
    }

    const attended = baselineAttended + presentFromHistory;
    const missed = baselineMissed + absentFromHistory;
    const total = attended + missed;

    // Never show shortage alerts when no attendance has been recorded
    if (total > 0 && 4 * attended < 3 * total) {
      const pct = Number(((attended / total) * 100).toFixed(1));
      const needed = Math.max(1, 3 * total - 4 * attended);
      notifications.push({
        id: `att-alert-${subject.id || subject.subjectName}`,
        type: 'attendance',
        title: `Low Attendance in ${subject.subjectName}`,
        message: `Your recorded attendance is ${pct}% (${attended}/${total}). You must attend the next ${needed} consecutive class${needed > 1 ? 'es' : ''} to reach 75%.`,
        urgency: 'high',
        timestamp: new Date().toISOString(),
        read: false
      });
    }
  });

  // 2. Assignment Reminders
  assignmentsList.forEach(task => {
    if (task.completed) return;

    if (!task.dueDate) return;

    const dueDateObj = parseDateOnly(task.dueDate);
    if (!dueDateObj) return;
    const diffTime = dueDateObj.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      notifications.push({
        id: `task-overdue-${task.id}`,
        type: 'assignment',
        title: `Overdue Assignment: ${task.title}`,
        message: `The deadline for ${task.subject || 'your assignment'} passed ${Math.abs(diffDays)} day${Math.abs(diffDays) > 1 ? 's' : ''} ago. Please submit as soon as possible.`,
        urgency: 'high',
        timestamp: new Date().toISOString(),
        read: false
      });
    } else if (diffDays === 0 || diffDays === 1) {
      notifications.push({
        id: `task-due-${task.id}`,
        type: 'assignment',
        title: `Assignment Due Tomorrow: ${task.title}`,
        message: `"${task.title}" for ${task.subject} is due ${diffDays === 0 ? 'today' : 'tomorrow'}! Make sure to finalize your submission.`,
        urgency: 'medium',
        timestamp: new Date().toISOString(),
        read: false
      });
    }
  });

  // 3. Examination Reminders
  examsList.forEach(exam => {
    if (!exam.examDate) return;
    const examDateObj = parseDateOnly(exam.examDate);
    if (!examDateObj) return;
    const diffTime = examDateObj.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 0 && diffDays <= 5) {
      notifications.push({
        id: `exam-reminder-${exam.id}`,
        type: 'exam',
        title: `Upcoming Exam: ${exam.subjectName}`,
        message: diffDays === 0 
          ? `Your ${exam.subjectName} examination is TODAY! Best of luck!` 
          : `${exam.subjectName} examination is in ${diffDays} day${diffDays > 1 ? 's' : ''}. Check your revision plan.`,
        urgency: diffDays <= 2 ? 'high' : 'medium',
        timestamp: new Date().toISOString(),
        read: false
      });
    }
  });

  // 4. Daily Study Reminder
  if (studyTodayMinutes < dailyGoalMinutes) {
    const remainingMinutes = dailyGoalMinutes - studyTodayMinutes;
    const remainingHours = (remainingMinutes / 60).toFixed(1);
    notifications.push({
      id: `study-reminder-${todayStr}`,
      type: 'study',
      title: 'Daily Study Goal Reminder',
      message: `You have completed ${Math.floor(studyTodayMinutes / 60)}h ${studyTodayMinutes % 60}m of your ${Math.floor(dailyGoalMinutes / 60)}h goal. ${remainingHours}h remaining for today!`,
      urgency: 'low',
      timestamp: new Date().toISOString(),
      read: false
    });
  }

  return notifications;
}
