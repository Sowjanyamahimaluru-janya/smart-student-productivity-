import express from 'express';
import { generateAnalyticsReport } from '../controllers/reportController.js';

const router = express.Router();

router.post('/analytics-summary', generateAnalyticsReport);

export default router;
