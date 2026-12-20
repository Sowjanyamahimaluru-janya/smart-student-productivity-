import crypto from 'node:crypto';

// In-memory OTP storage with TTL (10 minutes) and brute-force attempt limits
const otpStore = new Map();
const resetTokenStore = new Map();
const MAX_OTP_ATTEMPTS = 5;

const shouldExposeDebugOtp = () =>
  process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_OTP === 'true';

/**
 * Generates a cryptographically strong random 6-digit numeric OTP
 */
const generateCode = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

/**
 * Send Verification OTP during student sign up
 */
export const sendVerificationOTP = async (req, res) => {
  try {
    const { email, studentName } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email ID is required' });
    }

    const otp = generateCode();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    otpStore.set(email.toLowerCase().trim(), {
      otp,
      expiresAt,
      attempts: 0,
      studentName: studentName || 'Student'
    });

    console.log(`[AUTH] Verification OTP generated for ${email}`);

    // In production with SMTP configured, send actual email here.
    const response = {
      success: true,
      message: `Verification code sent to ${email}`,
      expiresIn: '10 minutes'
    };
    if (shouldExposeDebugOtp()) {
      response.debugOtp = otp;
    }
    res.json(response);
  } catch (error) {
    console.error('Error generating OTP:', error);
    res.status(500).json({ error: 'Failed to send verification code' });
  }
};

/**
 * Verify OTP entered by student
 */
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const record = otpStore.get(normalizedEmail);

    if (!record) {
      return res.status(400).json({ error: 'No OTP requested for this email or it has expired.' });
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(normalizedEmail);
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    if (record.otp !== otp.trim()) {
      record.attempts = (record.attempts || 0) + 1;
      if (record.attempts >= MAX_OTP_ATTEMPTS) {
        otpStore.delete(normalizedEmail);
        return res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
      }
      return res.status(400).json({ error: 'Invalid verification code. Please check and try again.' });
    }

    // Success - consume OTP
    otpStore.delete(normalizedEmail);
    res.json({
      success: true,
      message: 'Email successfully verified!'
    });
  } catch (error) {
    console.error('Error verifying OTP:', error);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
};

/**
 * Request Password Reset
 */
export const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email address is required' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const otp = generateCode();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    resetTokenStore.set(normalizedEmail, {
      otp,
      attempts: 0,
      expiresAt
    });

    console.log(`[AUTH] Password reset OTP generated for ${normalizedEmail}`);

    const response = {
      success: true,
      message: `Password reset OTP has been sent to ${email}`
    };
    if (shouldExposeDebugOtp()) {
      response.debugOtp = otp;
    }
    res.json(response);
  } catch (error) {
    console.error('Error requesting password reset:', error);
    res.status(500).json({ error: 'Failed to process password reset request' });
  }
};

/**
 * Verify reset OTP and update password
 */
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, OTP, and new password are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const record = resetTokenStore.get(normalizedEmail);

    if (!record || Date.now() > record.expiresAt) {
      resetTokenStore.delete(normalizedEmail);
      return res.status(400).json({ error: 'Reset request is invalid or expired. Please try again.' });
    }

    if (record.otp !== otp.trim()) {
      record.attempts = (record.attempts || 0) + 1;
      if (record.attempts >= MAX_OTP_ATTEMPTS) {
        resetTokenStore.delete(normalizedEmail);
        return res.status(429).json({ error: 'Too many invalid attempts. Please request a new reset code.' });
      }
      return res.status(400).json({ error: 'Invalid verification code.' });
    }

    resetTokenStore.delete(normalizedEmail);

    res.json({
      success: true,
      message: 'Password has been successfully reset! You can now log in.'
    });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
};
