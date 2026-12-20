import { dbWrapper } from './firebase';

const REPORTS_COLLECTION = 'reports';

export const reportService = {
  getReports: async (userId) => {
    return await dbWrapper.getItems(REPORTS_COLLECTION, [
      { field: 'userId', op: '==', value: userId }
    ]);
  },

  subscribeReports: (userId, callback) => {
    return dbWrapper.onDataChange(
      REPORTS_COLLECTION,
      [{ field: 'userId', op: '==', value: userId }],
      callback
    );
  },

  saveReportRecord: async (userId, { type, title, summary }) => {
    return await dbWrapper.addItem(REPORTS_COLLECTION, {
      userId,
      type, // 'attendance' | 'productivity'
      title,
      summary,
      generatedAt: new Date().toISOString()
    });
  },

  deleteReportRecord: async (reportId) => {
    return await dbWrapper.deleteItem(REPORTS_COLLECTION, reportId);
  }
};
