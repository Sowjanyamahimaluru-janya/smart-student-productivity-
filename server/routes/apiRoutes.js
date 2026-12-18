import express from 'express';
import { generateStudentNotifications } from '../services/notificationGenerator.js';

const router = express.Router();

// Dynamic notifications calculation based on student records
router.post('/notifications/generate', (req, res) => {
  try {
    const { attendanceList, assignmentsList, examsList, studyTodayMinutes, dailyGoalMinutes } = req.body;
    const notifications = generateStudentNotifications({
      attendanceList: attendanceList || [],
      assignmentsList: assignmentsList || [],
      examsList: examsList || [],
      studyTodayMinutes: studyTodayMinutes || 0,
      dailyGoalMinutes: dailyGoalMinutes || 180
    });
    res.json({ success: true, notifications });
  } catch (error) {
    console.error('Error evaluating notifications:', error);
    res.status(500).json({ error: 'Failed to evaluate notifications' });
  }
});

export default router;
