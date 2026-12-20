import { authServiceWrapper, dbWrapper, isRealFirebaseConfigured } from './firebase';

const USERS_COLLECTION = 'users';

export const authService = {
  // Sign up a new student
  signupStudent: async ({ studentName, rollNumber, email, password, department, academicYear }) => {
    // 1. Create auth user
    const cred = await authServiceWrapper.signUpWithEmail(
      email, 
      password, 
      studentName, 
      rollNumber, 
      department, 
      academicYear
    );
    const uid = cred.user.uid;

    // 2. Create student profile in Firestore users collection
    const userProfile = {
      uid,
      studentName: studentName.trim(),
      rollNumber: rollNumber.trim().toUpperCase(),
      email: email.trim().toLowerCase(),
      department: department.trim(),
      academicYear: academicYear.trim(),
      dailyGoalHours: 3, // default daily study goal
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await dbWrapper.setItem(USERS_COLLECTION, uid, userProfile);
    return { user: cred.user, profile: userProfile };
  },

  // Login with email or roll number
  loginStudent: async (identifier, password) => {
    let emailToUse = identifier.trim();

    // If identifier doesn't look like an email, lookup by rollNumber (local fallback only;
    // real Firebase rules intentionally block unauthenticated cross-user queries on `users`).
    if (!identifier.includes('@')) {
      if (isRealFirebaseConfigured) {
        throw new Error('Please log in using your registered email address.');
      }
      const matchedEmail = authServiceWrapper.findEmailByRollNumberLocal(identifier.trim());
      if (!matchedEmail) {
        throw new Error(`No student account found with Roll Number "${identifier}".`);
      }
      emailToUse = matchedEmail;
    }

    const cred = await authServiceWrapper.signInWithEmail(emailToUse, password);
    const profile = await dbWrapper.getDocById(USERS_COLLECTION, cred.user.uid);
    return { user: cred.user, profile };
  },

  // Logout
  logoutStudent: async () => {
    return await authServiceWrapper.signOutUser();
  },

  // Get current student profile
  getStudentProfile: async (uid) => {
    return await dbWrapper.getDocById(USERS_COLLECTION, uid);
  },

  // Update profile (uses merge upsert so missing profile docs never crash)
  updateStudentProfile: async (uid, data) => {
    const payload = { ...data, uid, updatedAt: new Date().toISOString() };
    const result = await dbWrapper.setItem(USERS_COLLECTION, uid, payload, true);
    if (!isRealFirebaseConfigured) {
      authServiceWrapper.syncLocalUserMetadata(uid, payload);
    }
    return result;
  },

  // Update password
  changeStudentPassword: async (newPassword) => {
    return await authServiceWrapper.updateUserPassword(newPassword);
  },

  // Send verification OTP via backend API
  sendVerificationOtp: async (email, studentName, rollNumber = '') => {
    if (!isRealFirebaseConfigured) {
      authServiceWrapper.checkLocalAccountAvailability(email, rollNumber);
    }
    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, studentName })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to send OTP');
      return data;
    } catch (err) {
      console.warn('API OTP dispatch failed, generating client fallback OTP:', err);
      // Fallback if backend server not reachable
      const fallbackOtp = Math.floor(100000 + Math.random() * 900000).toString();
      sessionStorage.setItem(`otp_${email.toLowerCase()}`, fallbackOtp);
      return { success: true, message: `Verification code: ${fallbackOtp}`, debugOtp: fallbackOtp };
    }
  },

  // Verify OTP
  verifyOtp: async (email, otp) => {
    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Invalid OTP');
      return data;
    } catch (err) {
      const stored = sessionStorage.getItem(`otp_${email.toLowerCase()}`);
      if (stored && stored === otp.trim()) {
        sessionStorage.removeItem(`otp_${email.toLowerCase()}`);
        return { success: true };
      }
      throw err;
    }
  },

  // Forgot password OTP / Firebase password reset email
  requestPasswordReset: async (email) => {
    if (isRealFirebaseConfigured) {
      await authServiceWrapper.sendFirebasePasswordReset(email.trim());
      return {
        success: true,
        firebaseEmailSent: true,
        message: `Password reset email sent to ${email}. Please check your inbox.`
      };
    }
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to request password reset');
      return data;
    } catch (err) {
      const fallbackOtp = Math.floor(100000 + Math.random() * 900000).toString();
      sessionStorage.setItem(`reset_otp_${email.toLowerCase()}`, fallbackOtp);
      return { success: true, message: `Password reset OTP: ${fallbackOtp}`, debugOtp: fallbackOtp };
    }
  },

  // Finalize password reset
  resetPasswordWithOtp: async (email, otp, newPassword) => {
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, newPassword })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Password reset failed');
      // In local fallback mode, persist the new hashed password for the local account
      if (!isRealFirebaseConfigured) {
        await authServiceWrapper.resetLocalPasswordByEmail(email, newPassword);
      }
      return data;
    } catch (err) {
      const stored = sessionStorage.getItem(`reset_otp_${email.toLowerCase()}`);
      if (stored && stored === otp.trim()) {
        sessionStorage.removeItem(`reset_otp_${email.toLowerCase()}`);
        // Also update stored local auth user password (hashed, never touches academic records)
        if (!isRealFirebaseConfigured) {
          await authServiceWrapper.resetLocalPasswordByEmail(email, newPassword);
        }
        return { success: true };
      }
      throw err;
    }
  }
};
