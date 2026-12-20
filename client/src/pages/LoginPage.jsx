import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import {
  GraduationCap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldAlert,
  KeyRound,
  CheckCircle2
} from 'lucide-react';
import { Modal } from '../components/Modal';

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState(''); // Email or Roll Number
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1: Email, 2: OTP & New Password
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [debugResetOtp, setDebugResetOtp] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Please enter your registered Email ID or Roll Number.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      await login(identifier.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Forgot password step 1: Request OTP
  const handleRequestReset = async (e) => {
    e.preventDefault();
    setForgotError('');
    if (!forgotEmail.trim()) {
      setForgotError('Please enter your registered email address.');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await authService.requestPasswordReset(forgotEmail.trim());
      if (res.firebaseEmailSent) {
        setForgotSuccessMsg(`Password reset link sent to ${forgotEmail.trim()}. Please check your inbox.`);
        setForgotSuccess(true);
        return;
      }
      if (res.debugOtp) {
        setDebugResetOtp(res.debugOtp);
      }
      setForgotStep(2);
    } catch (err) {
      setForgotError(err.message || 'Failed to request password reset.');
    } finally {
      setForgotLoading(false);
    }
  };

  // Forgot password step 2: Verify OTP and set new password
  const handleFinalizeReset = async (e) => {
    e.preventDefault();
    setForgotError('');

    if (!resetOtp.trim()) {
      setForgotError('Please enter the OTP sent to your email.');
      return;
    }
    if (newPassword.length < 8) {
      setForgotError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setForgotError('Passwords do not match.');
      return;
    }

    setForgotLoading(true);
    try {
      await authService.resetPasswordWithOtp(forgotEmail.trim(), resetOtp.trim(), newPassword);
      setForgotSuccessMsg('You can now sign in using your new credentials.');
      setForgotSuccess(true);
      setTimeout(() => {
        setShowForgotModal(false);
        setForgotStep(1);
        setForgotSuccess(false);
      }, 2000);
    } catch (err) {
      setForgotError(err.message || 'Password reset failed.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6FF] flex flex-col justify-center py-12 sm:px-6 lg:px-8">

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#5133B8] to-[#A78BFA] flex items-center justify-center text-white shadow-md shadow-[#6C4CE3]/20">
            <GraduationCap className="w-7 h-7" />
          </div>
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#241B3D] tracking-tight">
          Student Login
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-[#756B8A]">
          Enter your Email ID or Roll Number to access your dashboard
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-soft rounded-3xl sm:px-10 border border-[#E4DBFC]">

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">

            {/* Email ID or Roll Number */}
            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Email ID or Roll Number *
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#756B8A]">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  type="text"
                  placeholder="you@college.edu or your roll number"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 sm:text-sm border border-[#E4DBFC] rounded-xl focus:ring-2 focus:ring-[#6C4CE3] bg-white"
                />
              </div>
            </div>

            {/* Password with Visibility Toggle */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider">
                  Password *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(identifier.includes('@') ? identifier : '');
                    setShowForgotModal(true);
                  }}
                  className="text-xs font-semibold text-[#6C4CE3] hover:text-[#6C4CE3]"
                >
                  Forgot Password?
                </button>
              </div>

              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#756B8A]">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-10 py-2.5 sm:text-sm border border-[#E4DBFC] rounded-xl focus:ring-2 focus:ring-[#6C4CE3] bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#756B8A] hover:text-[#756B8A]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#6C4CE3] transition-all hover:scale-[1.01] disabled:opacity-50"
              >
                {loading ? 'Authenticating...' : 'Sign In'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </form>

          <div className="mt-6 text-center text-xs text-[#756B8A]">
            Don't have an account yet?{' '}
            <Link to="/signup" className="font-bold text-[#6C4CE3] hover:text-[#6C4CE3]">
              Create Account
            </Link>
          </div>

        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={showForgotModal}
        onClose={() => {
          setShowForgotModal(false);
          setForgotStep(1);
          setForgotError('');
          setForgotSuccess(false);
          setForgotSuccessMsg('');
        }}
        title="Reset Password"
        maxWidth="max-w-md"
      >
        {forgotSuccess ? (
          <div className="text-center py-6">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-[#241B3D]">Password Reset Sent!</h4>
            <p className="text-xs text-[#756B8A] mt-1">
              {forgotSuccessMsg || 'You can now sign in using your new credentials.'}
            </p>
          </div>
        ) : forgotStep === 1 ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <p className="text-xs text-[#756B8A]">
              Enter your registered student email address. We will send a secure password reset verification code.
            </p>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Registered Email ID
              </label>
              <input
                type="email"
                required
                placeholder="student@college.edu"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
              />
              {forgotError && <p className="text-rose-600 text-xs mt-1">{forgotError}</p>}
            </div>

            <button
              type="submit"
              disabled={forgotLoading}
              className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] disabled:opacity-50"
            >
              {forgotLoading ? 'Sending Code...' : 'Send Reset Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleFinalizeReset} className="space-y-4">
            <div className="p-2.5 bg-brand-50 border border-brand-200 rounded-xl text-xs text-brand-800">
              Code sent to <strong>{forgotEmail}</strong>.
              {debugResetOtp && (
                <div className="mt-1 font-mono font-bold text-[#5133B8]">
                  Reset OTP: {debugResetOtp}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Enter 6-Digit OTP
              </label>
              <input
                type="text"
                maxLength={6}
                required
                placeholder="123456"
                value={resetOtp}
                onChange={(e) => setResetOtp(e.target.value)}
                className="w-full text-center text-lg font-mono tracking-widest rounded-xl border border-[#E4DBFC] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2"
              />
              {forgotError && <p className="text-rose-600 text-xs mt-1">{forgotError}</p>}
            </div>

            <button
              type="submit"
              disabled={forgotLoading}
              className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] disabled:opacity-50"
            >
              {forgotLoading ? 'Updating Password...' : 'Reset & Save New Password'}
            </button>
          </form>
        )}
      </Modal>

    </div>
  );
};
