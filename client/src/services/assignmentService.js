import { dbWrapper } from './firebase';

const ASSIGNMENTS_COLLECTION = 'assignments';

export const assignmentService = {
  // Fetch assignments
  getAssignments: async (userId) => {
    return await dbWrapper.getItems(ASSIGNMENTS_COLLECTION, [
      { field: 'userId', op: '==', value: userId }
    ]);
  },

  subscribeAssignments: (userId, callback) => {
    return dbWrapper.onDataChange(
      ASSIGNMENTS_COLLECTION,
      [{ field: 'userId', op: '==', value: userId }],
      callback
    );
  },

  // Add new assignment
  addAssignment: async (userId, data) => {
    const newAssignment = {
      userId,
      title: data.title.trim(),
      subject: data.subject.trim(),
      dueDate: data.dueDate, // 'YYYY-MM-DD'
      priority: data.priority || 'Medium', // 'High' | 'Medium' | 'Low'
      category: data.category || 'Assignment', // 'Assignment' | 'Quiz' | 'Lab Report' | 'Project' | 'Preparation'
      description: data.description ? data.description.trim() : '',
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString()
    };
    return await dbWrapper.addItem(ASSIGNMENTS_COLLECTION, newAssignment);
  },

  // Edit assignment
  updateAssignment: async (assignmentId, updates) => {
    return await dbWrapper.updateItem(ASSIGNMENTS_COLLECTION, assignmentId, updates);
  },

  // Toggle completion
  toggleStatus: async (assignmentId, currentStatus) => {
    const completed = !currentStatus;
    return await dbWrapper.updateItem(ASSIGNMENTS_COLLECTION, assignmentId, {
      completed,
      completedAt: completed ? new Date().toISOString() : null
    });
  },

  // Delete assignment
  deleteAssignment: async (assignmentId) => {
    return await dbWrapper.deleteItem(ASSIGNMENTS_COLLECTION, assignmentId);
  },

  // Helper: check if due tomorrow or today
  isDueTomorrowOrToday: (dueDateStr) => {
    if (!dueDateStr) return false;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const due = new Date(dueDateStr);
    const dueNormalized = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const diffDays = Math.round((dueNormalized - today) / (1000 * 60 * 60 * 24));
    return diffDays === 0 || diffDays === 1;
  },

  // Helper: check if overdue
  isOverdue: (dueDateStr, completed) => {
    if (completed || !dueDateStr) return false;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const due = new Date(dueDateStr);
    const dueNormalized = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    return dueNormalized < today;
  }
};
