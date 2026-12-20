import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { GraduationCap, Mail, Lock, User, Hash, BookOpen, Calendar, ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Modal } from '../components/Modal';

export const SignupPage = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState({
    studentName: '',
    rollNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
    department: 'Computer Science & Engineering',
    academicYear: '3rd Year (Junior)'
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  // OTP Verification Modal State
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [debugOtp, setDebugOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpVerifying, setOtpVerifying] = useState(false);

  const departments = [
    'Computer Science & Engineering',
    'Information Technology',
    'Artificial Intelligence & Data Science',
    'Electronics & Communication Engineering',
    'Electrical & Electronics Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Chemical Engineering',
    'Biotechnology',
    'Management Studies (MBA)',
  ];

  const academicYears = [
    '1st Year (Freshman)',
    '2nd Year (Sophomore)',
    '3rd Year (Junior)',
    '4th Year (Senior)',
    'Postgraduate (Year 1)',
    'Postgraduate (Year 2)'
  ];

  const validate = () => {
    const errs = {};
    if (!formData.studentName.trim()) {
      errs.studentName = 'Student name is required';
    }

    if (!formData.rollNumber.trim()) {
      errs.rollNumber = 'Roll number is required';
    } else if (!/^[A-Za-z0-9\-_]{4,15}$/.test(formData.rollNumber.trim())) {
      errs.rollNumber = 'Roll number must be 4-15 alphanumeric characters (e.g. 21CS101)';
    }

    if (!formData.email.trim()) {
      errs.email = 'Email ID is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email.trim())) {
      errs.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      errs.password = 'Password is required';
    } else if (formData.password.length < 8) {
      errs.password = 'Password must contain at least 8 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }

    if (!formData.department) {
      errs.department = 'Department is required';
    }

    if (!formData.academicYear) {
      errs.academicYear = 'Academic year is required';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleInitialSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setLoading(true);
    try {
      // Step 1: Verify local email/roll availability and request email verification OTP
      const otpRes = await authService.sendVerificationOtp(
        formData.email,
        formData.studentName,
        formData.rollNumber
      );
      if (otpRes.debugOtp) {
        setDebugOtp(otpRes.debugOtp);
      }
      setShowOtpModal(true);
    } catch (err) {
      setServerError(err.message || 'Failed to initiate registration.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpAndCreateAccount = async (e) => {
    e.preventDefault();
    setOtpError('');
    if (!otpCode || otpCode.trim().length < 4) {
      setOtpError('Please enter the 6-digit verification code.');
      return;
    }

    setOtpVerifying(true);
    try {
      // Step 2: Verify OTP
      await authService.verifyOtp(formData.email, otpCode.trim());

      // Step 3: Register student in Firebase Auth & Firestore
      await signup({
        studentName: formData.studentName,
        rollNumber: formData.rollNumber,
        email: formData.email,
        password: formData.password,
        department: formData.department,
        academicYear: formData.academicYear
      });

      setShowOtpModal(false);
      navigate('/dashboard');
    } catch (err) {
      setOtpError(err.message || 'Verification failed. Please check the code.');
    } finally {
      setOtpVerifying(false);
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
          Student Registration
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-[#756B8A]">
          Create your account to start managing attendance and productivity
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl px-4">
        <div className="bg-white py-8 px-6 shadow-soft rounded-3xl sm:px-10 border border-[#E4DBFC]">

          {serverError && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 flex-shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleInitialSubmit} className="space-y-4">

            {/* Student Name */}
            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Student Full Name *
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#756B8A]">
                  <User className="h-5 w-5" />
                </div>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={formData.studentName}
                  onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                  className="block w-full pl-10 pr-3 py-2.5 sm:text-sm border border-[#E4DBFC] rounded-xl focus:ring-2 focus:ring-[#6C4CE3] focus:border-[#6C4CE3] bg-white"
                />
              </div>
              {errors.studentName && <p className="text-rose-600 text-xs mt-1">{errors.studentName}</p>}
            </div>

            {/* Roll Number & Email in 2 columns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Roll / ID Number *
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#756B8A]">
                    <Hash className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    placeholder="Enter your roll number"
                    value={formData.rollNumber}
                    onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value.toUpperCase() })}
                    className="block w-full pl-9 pr-3 py-2.5 sm:text-sm border border-[#E4DBFC] rounded-xl focus:ring-2 focus:ring-[#6C4CE3] bg-white uppercase font-mono"
                  />
                </div>
                {errors.rollNumber && <p className="text-rose-600 text-xs mt-1">{errors.rollNumber}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Email ID *
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#756B8A]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    placeholder="student@college.edu"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="block w-full pl-9 pr-3 py-2.5 sm:text-sm border border-[#E4DBFC] rounded-xl focus:ring-2 focus:ring-[#6C4CE3] bg-white"
                  />
                </div>
                {errors.email && <p className="text-rose-600 text-xs mt-1">{errors.email}</p>}
              </div>
            </div>

            {/* Department & Academic Year */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Department / Branch *
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#756B8A]">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="block w-full pl-9 pr-3 py-2.5 sm:text-sm border border-[#E4DBFC] rounded-xl focus:ring-2 focus:ring-[#6C4CE3] bg-white"
                  >
                    {departments.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                {errors.department && <p className="text-rose-600 text-xs mt-1">{errors.department}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Academic Year *
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#756B8A]">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <select
                    value={formData.academicYear}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                    className="block w-full pl-9 pr-3 py-2.5 sm:text-sm border border-[#E4DBFC] rounded-xl focus:ring-2 focus:ring-[#6C4CE3] bg-white"
                  >
                    {academicYears.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
                {errors.academicYear && <p className="text-rose-600 text-xs mt-1">{errors.academicYear}</p>}
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Password (min 8 chars) *
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#756B8A]">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="block w-full pl-9 pr-3 py-2.5 sm:text-sm border border-[#E4DBFC] rounded-xl focus:ring-2 focus:ring-[#6C4CE3] bg-white"
                  />
                </div>
                {errors.password && <p className="text-rose-600 text-xs mt-1">{errors.password}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                  Confirm Password *
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#756B8A]">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="block w-full pl-9 pr-3 py-2.5 sm:text-sm border border-[#E4DBFC] rounded-xl focus:ring-2 focus:ring-[#6C4CE3] bg-white"
                  />
                </div>
                {errors.confirmPassword && <p className="text-rose-600 text-xs mt-1">{errors.confirmPassword}</p>}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#6C4CE3] transition-all hover:scale-[1.01] disabled:opacity-50"
              >
                {loading ? 'Sending Verification...' : 'Sign Up'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </form>

          <div className="mt-6 text-center text-xs text-[#756B8A]">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#6C4CE3] hover:text-[#6C4CE3]">
              Sign In
            </Link>
          </div>

        </div>
      </div>

      {/* Email Verification / OTP Modal */}
      <Modal
        isOpen={showOtpModal}
        onClose={() => setShowOtpModal(false)}
        title="Verify Student Email"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleVerifyOtpAndCreateAccount} className="space-y-4">
          <div className="p-3 bg-brand-50 border border-brand-200 rounded-xl text-xs text-brand-800">
            <p className="font-semibold">Email Verification Code Sent</p>
            <p className="mt-1">
              We have dispatched a 6-digit verification code to <strong>{formData.email}</strong>.
            </p>
            {debugOtp && (
              <div className="mt-2 p-2 bg-white rounded-lg border border-brand-300 text-center">
                <span className="text-xs text-[#756B8A]">Instant Verification OTP: </span>
                <span className="text-base font-mono font-bold text-[#5133B8]">{debugOtp}</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Enter 6-Digit Code
            </label>
            <input
              type="text"
              maxLength={6}
              placeholder="123456"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              className="block w-full text-center tracking-widest text-xl font-mono py-2.5 border border-[#E4DBFC] rounded-xl focus:ring-2 focus:ring-[#6C4CE3] bg-white"
            />
            {otpError && <p className="text-rose-600 text-xs mt-1">{otpError}</p>}
          </div>

          <button
            type="submit"
            disabled={otpVerifying}
            className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            {otpVerifying ? 'Verifying & Creating Profile...' : 'Verify & Complete Sign Up'}
            <CheckCircle2 className="w-4 h-4" />
          </button>
        </form>
      </Modal>

    </div>
  );
};
