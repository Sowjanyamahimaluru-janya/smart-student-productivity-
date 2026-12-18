import express from 'express';
import { 
  sendVerificationOTP, 
  verifyOTP, 
  requestPasswordReset, 
  resetPassword 
} from '../controllers/authController.js';

const router = express.Router();

// Route to dispatch email verification OTP
router.post('/send-otp', sendVerificationOTP);

// Route to verify OTP
router.post('/verify-otp', verifyOTP);

// Route to initiate password reset
router.post('/forgot-password', requestPasswordReset);

// Route to finalize password reset
router.post('/reset-password', resetPassword);

export default router;
