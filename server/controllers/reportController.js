/**
 * Computes recorded attendance counts for a single subject.
 * Total Classes Held = Present + Absent recorded sessions only.
 * Unmarked/planned semester classes are never treated as missed.
 */
const computeSubjectCounts = (subject = {}) => {
  const rawHistory = Array.isArray(subject.history) ? subject.history : [];
  const validHistory = rawHistory.filter(
    (h) => h && (h.status === 'present' || h.status === 'absent')
  );
  const presentFromHistory = validHistory.filter((h) => h.status === 'present').length;
  const absentFromHistory = validHistory.filter((h) => h.status === 'absent').length;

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

    // If storedAttended matches history and there are extra "missed" classes,
    // those came from the old bug counting planned/unrecorded classes as absent.
    if (extraAttended > 0) {
      baselineAttended = extraAttended;
      baselineMissed = extraMissed;
    }
  }

  const attendedClasses = baselineAttended + presentFromHistory;
  const missedClasses = baselineMissed + absentFromHistory;
  const totalClasses = attendedClasses + missedClasses;

  return { attendedClasses, missedClasses, totalClasses };
};

/**
 * Generates an aggregated analytics summary report for a student
 */
export const generateAnalyticsReport = (req, res) => {
  try {
    const { student, attendanceList, assignmentsList, studySessionsList } = req.body;

    // Attendance stats strictly from recorded Present + Absent sessions
    let totalClasses = 0;
    let attendedClasses = 0;
    let missedClasses = 0;

    for (const subject of attendanceList || []) {
      const counts = computeSubjectCounts(subject);
      totalClasses += counts.totalClasses;
      attendedClasses += counts.attendedClasses;
      missedClasses += counts.missedClasses;
    }

    const hasAttendanceRecords = totalClasses > 0;
    const overallAttendancePct = hasAttendanceRecords
      ? Number(((attendedClasses / totalClasses) * 100).toFixed(1))
      : null;
    const isSafe = hasAttendanceRecords && 4 * attendedClasses >= 3 * totalClasses;
    const classesToReach75 =
      hasAttendanceRecords && !isSafe ? Math.max(1, 3 * totalClasses - 4 * attendedClasses) : 0;

    // Assignment stats
    const totalAssignments = (assignmentsList || []).length;
    const completedAssignments = (assignmentsList || []).filter((a) => a.completed).length;
    const pendingAssignments = totalAssignments - completedAssignments;
    const assignmentCompletionPct =
      totalAssignments > 0 ? Math.round((completedAssignments / totalAssignments) * 100) : 0;

    // Study hours stats
    const totalStudyMinutes = (studySessionsList || []).reduce(
      (acc, curr) => acc + (Number(curr.durationMinutes) || 0),
      0
    );
    const totalStudyHours = (totalStudyMinutes / 60).toFixed(1);

    // Productivity score formula:
    // Attendance weight: 35%, Assignments weight: 35%, Study consistency weight: 30%
    const attendanceComponent = hasAttendanceRecords ? (overallAttendancePct / 100) * 35 : 0;
    const assignmentComponent = (assignmentCompletionPct / 100) * 35;
    const studyGoalHours = Math.max(1, Number(student && student.dailyGoalHours) || 3);
    const studyComponent = Math.min(1, totalStudyMinutes / (studyGoalHours * 60 * 7)) * 30;
    const isBrandNew = !hasAttendanceRecords && totalAssignments === 0 && totalStudyMinutes === 0;
    const productivityScore = isBrandNew
      ? 0
      : Math.min(100, Math.round(attendanceComponent + assignmentComponent + studyComponent));

    res.json({
      success: true,
      data: {
        student: student || {},
        attendance: {
          totalClasses,
          attendedClasses,
          missedClasses,
          percentage: overallAttendancePct,
          hasRecords: hasAttendanceRecords,
          classesToReach75,
          status: !hasAttendanceRecords ? 'No attendance records yet' : isSafe ? 'Safe' : 'Below 75%'
        },
        assignments: {
          total: totalAssignments,
          completed: completedAssignments,
          pending: pendingAssignments,
          completionRate: assignmentCompletionPct
        },
        study: {
          totalMinutes: totalStudyMinutes,
          totalHours: totalStudyHours
        },
        productivity: {
          score: productivityScore,
          tier:
            productivityScore >= 85
              ? 'Outstanding'
              : productivityScore >= 70
                ? 'Proficient'
                : productivityScore > 0
                  ? 'Needs Improvement'
                  : 'Getting Started'
        },
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ error: 'Failed to generate report summary' });
  }
};
