import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { authService } from '../services/authService';
import { authServiceWrapper } from '../services/firebase';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const authSeqRef = useRef(0);

  // Initialize and observe auth state (guarded against stale async profile fetches)
  useEffect(() => {
    const unsubscribe = authServiceWrapper.onAuthStateChange(async (firebaseUser) => {
      const seq = ++authSeqRef.current;
      try {
        if (firebaseUser) {
          setUser(firebaseUser);
          const studentProfile = await authService.getStudentProfile(firebaseUser.uid);
          if (seq === authSeqRef.current) {
            setProfile(studentProfile);
          }
        } else {
          if (seq === authSeqRef.current) {
            setUser(null);
            setProfile(null);
          }
        }
      } catch (err) {
        console.error('Error fetching student profile on auth change:', err);
        if (seq === authSeqRef.current && !firebaseUser) {
          setProfile(null);
        }
      } finally {
        if (seq === authSeqRef.current) {
          setLoading(false);
        }
      }
    });

    return () => {
      authSeqRef.current++;
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const login = async (identifier, password) => {
    setLoading(true);
    try {
      const res = await authService.loginStudent(identifier, password);
      setUser(res.user);
      setProfile(res.profile);
      return res;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (data) => {
    setLoading(true);
    try {
      const res = await authService.signupStudent(data);
      setUser(res.user);
      setProfile(res.profile);
      return res;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logoutStudent();
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates) => {
    if (!user) throw new Error('No student authenticated');
    const payload = {
      ...updates,
      email: profile?.email || user.email
    };
    await authService.updateStudentProfile(user.uid, payload);
    setProfile(prev => ({ ...(prev || {}), ...payload, uid: user.uid }));
  };

  const changePassword = async (newPassword) => {
    await authService.changeStudentPassword(newPassword);
  };

  const refreshProfile = async () => {
    if (user) {
      const updated = await authService.getStudentProfile(user.uid);
      setProfile(updated);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      loading,
      login,
      signup,
      logout,
      updateProfile,
      changePassword,
      refreshProfile,
      isAuthenticated: Boolean(user)
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
