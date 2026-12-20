import { dbWrapper } from './firebase';
import { parseLocalDate, getLocalTodayStart } from '../utils/dateUtils';

const EXAMS_COLLECTION = 'exams';
const REVISION_COLLECTION = 'revisionPlans';

export const examService = {
  // Fetch exams for a student
  getExams: async (userId) => {
    return await dbWrapper.getItems(EXAMS_COLLECTION, [
      { field: 'userId', op: '==', value: userId }
    ]);
  },

  subscribeExams: (userId, callback) => {
    return dbWrapper.onDataChange(
      EXAMS_COLLECTION,
      [{ field: 'userId', op: '==', value: userId }],
      callback
    );
  },

  // Add exam
  addExam: async (userId, data) => {
    const newExam = {
      userId,
      subjectName: data.subjectName.trim(),
      examDate: data.examDate, // 'YYYY-MM-DD'
      examTime: data.examTime || '10:00 AM',
      examType: data.examType || 'Final Examination', // 'Midterm' | 'Final' | 'Quiz' | 'Practical'
      room: data.room ? data.room.trim() : '',
      syllabus: data.syllabus ? data.syllabus.trim() : '',
      createdAt: new Date().toISOString()
    };
    return await dbWrapper.addItem(EXAMS_COLLECTION, newExam);
  },

  // Update exam
  updateExam: async (examId, updates) => {
    return await dbWrapper.updateItem(EXAMS_COLLECTION, examId, updates);
  },

  // Delete exam and its associated revision topics (owned by the same user)
  deleteExam: async (examId, userId = null) => {
    if (userId) {
      const topics = await examService.getRevisionTopics(userId, examId);
      for (const topic of topics) {
        await dbWrapper.deleteItem(REVISION_COLLECTION, topic.id);
      }
    }
    return await dbWrapper.deleteItem(EXAMS_COLLECTION, examId);
  },

  // Revision topics
  getRevisionTopics: async (userId, examId) => {
    return await dbWrapper.getItems(REVISION_COLLECTION, [
      { field: 'userId', op: '==', value: userId },
      { field: 'examId', op: '==', value: examId }
    ]);
  },

  addRevisionTopic: async (userId, examId, { topicName, priority = 'Medium', notes = '' }) => {
    const item = {
      userId,
      examId,
      topicName: topicName.trim(),
      priority,
      status: 'pending', // 'pending' | 'in_progress' | 'mastered'
      notes: notes.trim(),
      createdAt: new Date().toISOString()
    };
    return await dbWrapper.addItem(REVISION_COLLECTION, item);
  },

  updateTopicStatus: async (topicId, status) => {
    return await dbWrapper.updateItem(REVISION_COLLECTION, topicId, { status });
  },

  deleteTopic: async (topicId) => {
    return await dbWrapper.deleteItem(REVISION_COLLECTION, topicId);
  },

  // Calculate days remaining (local timezone safe)
  getDaysRemaining: (examDateStr) => {
    const examNormalized = parseLocalDate(examDateStr);
    if (!examNormalized) return { days: 0, text: 'No Date', isPast: false, isToday: false };
    const today = getLocalTodayStart();

    const diffTime = examNormalized.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return { days: 0, text: 'Today', isPast: false, isToday: true };
    }
    if (diffDays === 1) {
      return { days: 1, text: '1 day left', isPast: false, isToday: false };
    }
    if (diffDays > 1) {
      return { days: diffDays, text: `${diffDays} days left`, isPast: false, isToday: false };
    }
    return { days: Math.abs(diffDays), text: `${Math.abs(diffDays)} days ago`, isPast: true, isToday: false };
  }
};
