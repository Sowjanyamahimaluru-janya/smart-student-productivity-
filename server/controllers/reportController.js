/**
 * Generates an aggregated analytics summary report for a student
 */
export const generateAnalyticsReport = (req, res) => {
  try {
    const { student, attendanceList, assignmentsList, studySessionsList, examsList } = req.body;

    // Attendance stats
    const totalClasses = (attendanceList || []).reduce((acc, curr) => acc + (Number(curr.totalClasses) || 0), 0);
    const attendedClasses = (attendanceList || []).reduce((acc, curr) => acc + (Number(curr.attendedClasses) || 0), 0);
    const overallAttendancePct = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 100;

    // Assignment stats
    const totalAssignments = (assignmentsList || []).length;
    const completedAssignments = (assignmentsList || []).filter(a => a.completed).length;
    const pendingAssignments = totalAssignments - completedAssignments;
    const assignmentCompletionPct = totalAssignments > 0 ? Math.round((completedAssignments / totalAssignments) * 100) : 100;

    // Study hours stats
    const totalStudyMinutes = (studySessionsList || []).reduce((acc, curr) => acc + (Number(curr.durationMinutes) || 0), 0);
    const totalStudyHours = (totalStudyMinutes / 60).toFixed(1);

    // Productivity score formula:
    // Attendance weight: 35%
    // Assignments weight: 35%
    // Study consistency weight: 30%
    const attendanceComponent = (overallAttendancePct / 100) * 35;
    const assignmentComponent = (assignmentCompletionPct / 100) * 35;
    const studyGoalHours = (student && student.dailyGoalHours) || 3;
    const studyComponent = Math.min(1, (totalStudyMinutes / (studyGoalHours * 60 * 7))) * 30; // normalized to weekly
    const productivityScore = Math.min(100, Math.round(attendanceComponent + assignmentComponent + (studyComponent || 20)));

    res.json({
      success: true,
      data: {
        student: student || {},
        attendance: {
          totalClasses,
          attendedClasses,
          missedClasses: totalClasses - attendedClasses,
          percentage: overallAttendancePct,
          status: overallAttendancePct >= 75 ? 'Good' : 'Critical'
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
          tier: productivityScore >= 85 ? 'Outstanding' : productivityScore >= 70 ? 'Proficient' : 'Needs Improvement'
        },
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ error: 'Failed to generate report summary' });
  }
};
