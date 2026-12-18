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
  const todayStr = now.toISOString().split('T')[0];

  // 1. Attendance Alerts
  attendanceList.forEach(subject => {
    const total = Number(subject.totalClasses) || 0;
    const attended = Number(subject.attendedClasses) || 0;
    const pct = total > 0 ? (attended / total) * 100 : 100;

    if (total > 0 && pct < 75) {
      // Calculate how many consecutive classes are needed to reach 75%
      // (attended + x) / (total + x) >= 0.75 => x >= (0.75 * total - attended) / 0.25 = 3 * total - 4 * attended
      const needed = Math.max(1, Math.ceil(3 * total - 4 * attended));
      notifications.push({
        id: `att-alert-${subject.id || subject.subjectName}`,
        type: 'attendance',
        title: `Low Attendance in ${subject.subjectName}`,
        message: `Your attendance is currently ${Math.round(pct)}% (below 75%). You must attend the next ${needed} consecutive class${needed > 1 ? 'es' : ''} to recover.`,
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

    const dueDateObj = new Date(task.dueDate);
    const diffTime = dueDateObj.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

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
    const examDateObj = new Date(exam.examDate);
    const diffTime = examDateObj.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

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
