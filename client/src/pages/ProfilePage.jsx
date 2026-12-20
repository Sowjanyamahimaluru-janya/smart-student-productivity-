import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  UserCircle2, 
  Mail, 
  Hash, 
  BookOpen, 
  Calendar, 
  Edit3, 
  CheckCircle2, 
  ShieldAlert, 
  KeyRound,
  Loader2
} from 'lucide-react';
import { Modal } from '../components/Modal';

export const ProfilePage = () => {
  const { user, profile, updateProfile, changePassword } = useAuth();

  // Edit Profile Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState({
    studentName: profile?.studentName || '',
    rollNumber: profile?.rollNumber || '',
    department: profile?.department || '',
    academicYear: profile?.academicYear || '',
    dailyGoalHours: profile?.dailyGoalHours || 3
  });
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  const [loading, setLoading] = useState(false);

  // Change Password Modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwords, setPasswords] = useState({
    newPassword: '',
    confirmNewPassword: ''
  });
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passLoading, setPassLoading] = useState(false);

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

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (!formData.studentName.trim() || !formData.rollNumber.trim()) {
      setProfileError('Student Name and Roll Number are required.');
      return;
    }
    if (!/^[A-Za-z0-9\-_]{4,15}$/.test(formData.rollNumber.trim())) {
      setProfileError('Roll number must be 4-15 alphanumeric characters (e.g. 21CS101).');
      return;
    }

    setLoading(true);
    try {
      await updateProfile({
        studentName: formData.studentName.trim(),
        rollNumber: formData.rollNumber.trim().toUpperCase(),
        department: formData.department,
        academicYear: formData.academicYear,
        dailyGoalHours: Number(formData.dailyGoalHours) || 3
      });
      setProfileSuccess('Profile successfully updated!');
      setTimeout(() => {
        setShowEditModal(false);
        setProfileSuccess('');
      }, 1500);
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (passwords.newPassword.length < 8) {
      setPasswordError('New password must contain at least 8 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setPassLoading(true);
    try {
      await changePassword(passwords.newPassword);
      setPasswordSuccess('Password successfully updated!');
      setPasswords({ newPassword: '', confirmNewPassword: '' });
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordSuccess('');
      }, 1500);
    } catch (err) {
      setPasswordError(err.message || 'Failed to change password.');
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-4xl mx-auto">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#241B3D] tracking-tight flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3]">
            <UserCircle2 className="w-7 h-7" />
          </div>
          Student Profile Management
        </h1>
        <p className="text-xs sm:text-sm text-[#756B8A] mt-1">
          View and manage your verified academic credentials and account security settings.
        </p>
      </div>

      {/* Profile Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E4DBFC] shadow-soft">
        
        {/* Top identity banner */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 pb-6 border-b border-[#F1EDFF]">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-[#5133B8] to-[#6C4CE3] text-white font-extrabold text-3xl flex items-center justify-center shadow-md shadow-[#6C4CE3]/20">
            {profile?.studentName ? profile.studentName.charAt(0).toUpperCase() : 'S'}
          </div>

          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#241B3D]">
              {profile?.studentName || 'Student'}
            </h2>
            <p className="text-xs font-semibold text-[#6C4CE3] mt-0.5">
              Roll Number: <span className="font-mono text-[#241B3D]">{profile?.rollNumber || 'Active'}</span>
            </p>
            <div className="mt-2 flex items-center justify-center sm:justify-start gap-2 flex-wrap text-xs">
              <span className="px-3 py-1 rounded-full bg-[#F1EDFF] text-[#241B3D] font-medium">
                {profile?.department || 'Department'}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#F8F6FF] text-[#6C4CE3] font-bold border border-[#E4DBFC]">
                {profile?.academicYear || 'Academic Year'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFormData({
                  studentName: profile?.studentName || '',
                  rollNumber: profile?.rollNumber || '',
                  department: profile?.department || '',
                  academicYear: profile?.academicYear || '',
                  dailyGoalHours: profile?.dailyGoalHours || 3
                });
                setShowEditModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs shadow-md shadow-[#6C4CE3]/20 transition-all hover:scale-[1.02]"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E4DBFC] bg-white hover:bg-[#F1EDFF] text-[#241B3D] font-bold text-xs shadow-soft transition-all"
            >
              <KeyRound className="w-4 h-4 text-[#6C4CE3]" />
              <span>Change Password</span>
            </button>
          </div>
        </div>

        {/* Detailed Fields Grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          
          <div className="p-4 bg-[#F8F6FF] rounded-2xl border border-[#E4DBFC] flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white text-[#6C4CE3] shadow-sm">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-[#756B8A] font-bold uppercase tracking-wider block">Email Address</span>
              <span className="text-sm font-semibold text-[#241B3D]">{profile?.email || user?.email}</span>
            </div>
          </div>

          <div className="p-4 bg-[#F8F6FF] rounded-2xl border border-[#E4DBFC] flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white text-[#6C4CE3] shadow-sm">
              <Hash className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-[#756B8A] font-bold uppercase tracking-wider block">College Roll Number</span>
              <span className="text-sm font-semibold font-mono text-[#241B3D]">{profile?.rollNumber || 'N/A'}</span>
            </div>
          </div>

          <div className="p-4 bg-[#F8F6FF] rounded-2xl border border-[#E4DBFC] flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white text-[#6C4CE3] shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-[#756B8A] font-bold uppercase tracking-wider block">Branch / Department</span>
              <span className="text-sm font-semibold text-[#241B3D]">{profile?.department || 'N/A'}</span>
            </div>
          </div>

          <div className="p-4 bg-[#F8F6FF] rounded-2xl border border-[#E4DBFC] flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white text-[#6C4CE3] shadow-sm">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-[#756B8A] font-bold uppercase tracking-wider block">Current Academic Year</span>
              <span className="text-sm font-semibold text-[#241B3D]">{profile?.academicYear || 'N/A'}</span>
            </div>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: EDIT PROFILE                                                     */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Student Profile"
      >
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          {profileError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{profileError}</span>
            </div>
          )}
          {profileSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{profileSuccess}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Student Full Name *
            </label>
            <input
              type="text"
              required
              value={formData.studentName}
              onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Roll / Registration Number *
            </label>
            <input
              type="text"
              required
              value={formData.rollNumber}
              onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value.toUpperCase() })}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white uppercase font-mono text-[#241B3D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Department
              </label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
              >
                {departments.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Academic Year
              </label>
              <select
                value={formData.academicYear}
                onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
              >
                {academicYears.map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowEditModal(false)}
              className="px-4 py-2.5 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-md shadow-[#6C4CE3]/20 flex items-center gap-1.5 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Profile Changes</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 2: CHANGE PASSWORD                                                  */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        title="Change Account Password"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          {passwordError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{passwordError}</span>
            </div>
          )}
          {passwordSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              New Password (min 8 chars) *
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Confirm New Password *
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={passwords.confirmNewPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmNewPassword: e.target.value })}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#6C4CE3] bg-white text-[#241B3D]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowPasswordModal(false)}
              className="px-4 py-2.5 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={passLoading}
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-md shadow-[#6C4CE3]/20 flex items-center gap-1.5 disabled:opacity-50"
            >
              {passLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Update Password</span>
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
};
