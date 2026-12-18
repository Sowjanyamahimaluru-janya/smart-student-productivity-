import { authServiceWrapper, dbWrapper } from './firebase';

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

    // If identifier doesn't look like an email, lookup by rollNumber
    if (!identifier.includes('@')) {
      const users = await dbWrapper.getItems(USERS_COLLECTION, [
        { field: 'rollNumber', op: '==', value: identifier.trim().toUpperCase() }
      ]);
      if (!users || users.length === 0) {
        throw new Error(`No student account found with Roll Number "${identifier}".`);
      }
      emailToUse = users[0].email;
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

  // Update profile
  updateStudentProfile: async (uid, data) => {
    return await dbWrapper.updateItem(USERS_COLLECTION, uid, data);
  },

  // Update password
  changeStudentPassword: async (newPassword) => {
    return await authServiceWrapper.updateUserPassword(newPassword);
  },

  // Send verification OTP via backend API
  sendVerificationOtp: async (email, studentName) => {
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

  // Forgot password OTP
  requestPasswordReset: async (email) => {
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
      return data;
    } catch (err) {
      const stored = sessionStorage.getItem(`reset_otp_${email.toLowerCase()}`);
      if (stored && stored === otp.trim()) {
        sessionStorage.removeItem(`reset_otp_${email.toLowerCase()}`);
        // Also update stored mock user if present
        const raw = localStorage.getItem('smart_student_auth_users');
        if (raw) {
          const users = JSON.parse(raw);
          const u = users.find(x => x.email.toLowerCase() === email.toLowerCase());
          if (u) {
            u.password = newPassword;
            localStorage.setItem('smart_student_auth_users', JSON.stringify(users));
          }
        }
        return { success: true };
      }
      throw err;
    }
  }
};
