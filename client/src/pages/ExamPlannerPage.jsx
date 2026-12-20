import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { examService } from '../services/examService';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { 
  GraduationCap, 
  Plus, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Trash2, 
  Edit3, 
  BookOpen, 
  AlertCircle,
  Bell,
  ListTodo
} from 'lucide-react';

export const ExamPlannerPage = () => {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add / Edit Exam Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [formData, setFormData] = useState({
    subjectName: '',
    examDate: '',
    examTime: '10:00 AM',
    examType: 'Final Examination',
    room: '',
    syllabus: ''
  });

  // Revision Planner Modal State
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [selectedExamForRevision, setSelectedExamForRevision] = useState(null);
  const [revisionTopics, setRevisionTopics] = useState([]);
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicPriority, setNewTopicPriority] = useState('Medium');

  useEffect(() => {
    if (!user?.uid) {
      setExams([]);
      setRevisionTopics([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribe = examService.subscribeExams(user.uid, (data) => {
      // Sort chronologically
      const sorted = [...data].sort((a, b) => new Date(a.examDate) - new Date(b.examDate));
      setExams(sorted);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user?.uid]);

  const handleSaveExam = async (e) => {
    e.preventDefault();
    if (!formData.subjectName.trim() || !formData.examDate) return;

    try {
      if (editingExam) {
        await examService.updateExam(editingExam.id, formData);
      } else {
        await examService.addExam(user.uid, formData);
      }
      setShowAddModal(false);
      setEditingExam(null);
      setFormData({
        subjectName: '',
        examDate: '',
        examTime: '10:00 AM',
        examType: 'Final Examination',
        room: '',
        syllabus: ''
      });
    } catch (err) {
      console.error('Failed to save exam:', err);
    }
  };

  const handleDeleteExam = async (examId) => {
    if (window.confirm('Are you sure you want to delete this examination schedule and its revision topics?')) {
      try {
        await examService.deleteExam(examId, user?.uid);
      } catch (err) {
        console.error('Failed to delete exam:', err);
      }
    }
  };

  const openEditModal = (exam) => {
    setEditingExam(exam);
    setFormData({
      subjectName: exam.subjectName,
      examDate: exam.examDate,
      examTime: exam.examTime || '10:00 AM',
      examType: exam.examType || 'Final Examination',
      room: exam.room || '',
      syllabus: exam.syllabus || ''
    });
    setShowAddModal(true);
  };

  // Revision topics management
  const openRevisionPlanner = async (exam) => {
    setSelectedExamForRevision(exam);
    setRevisionTopics([]);
    setShowRevisionModal(true);
    try {
      const topics = await examService.getRevisionTopics(user.uid, exam.id);
      setRevisionTopics(topics);
    } catch (err) {
      console.error('Failed to load revision topics:', err);
    }
  };

  const handleAddTopic = async (e) => {
    e.preventDefault();
    if (!newTopicName.trim() || !selectedExamForRevision) return;

    try {
      const added = await examService.addRevisionTopic(user.uid, selectedExamForRevision.id, {
        topicName: newTopicName,
        priority: newTopicPriority
      });
      setRevisionTopics(prev => [...prev, added]);
      setNewTopicName('');
    } catch (err) {
      console.error('Failed to add topic:', err);
    }
  };

  const handleToggleTopic = async (topicId, currentStatus) => {
    const nextStatus = currentStatus === 'mastered' ? 'pending' : 'mastered';
    try {
      await examService.updateTopicStatus(topicId, nextStatus);
      setRevisionTopics(prev => prev.map(t => t.id === topicId ? { ...t, status: nextStatus } : t));
    } catch (err) {
      console.error('Failed to toggle topic:', err);
    }
  };

  const handleDeleteTopic = async (topicId) => {
    try {
      await examService.deleteTopic(topicId);
      setRevisionTopics(prev => prev.filter(t => t.id !== topicId));
    } catch (err) {
      console.error('Failed to delete topic:', err);
    }
  };

  // Find approaching exams (<= 5 days)
  const approachingExams = exams.filter(e => {
    const diff = examService.getDaysRemaining(e.examDate);
    return !diff.isPast && diff.days <= 5;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#241B3D] tracking-tight flex items-center gap-2.5">
            <GraduationCap className="w-8 h-8 text-[#6C4CE3]" />
            Exam Planner & Revision
          </h1>
          <p className="text-xs sm:text-sm text-[#756B8A] mt-1">
            Track examination countdowns, schedules, and topic revision checklists.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingExam(null);
            setFormData({
              subjectName: '',
              examDate: '',
              examTime: '10:00 AM',
              examType: 'Final Examination',
              room: '',
              syllabus: ''
            });
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs shadow-md shadow-[#6C4CE3]/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Examination</span>
        </button>
      </div>

      {/* Approaching Examination Reminder Banner (within 5 days) */}
      {approachingExams.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between gap-3 shadow-soft animate-pulse-slow">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <div>
              <p className="font-bold text-sm">Critical Exam Preparation Reminder!</p>
              <p className="text-rose-800">
                You have {approachingExams.length} exam{approachingExams.length > 1 ? 's' : ''} in the next 5 days: <strong>{approachingExams.map(e => `${e.subjectName} (${examService.getDaysRemaining(e.examDate).text})`).join(', ')}</strong>. Start your revision!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Scheduled Exams Cards */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-[#241B3D]">
          Examination Schedule & Live Countdowns
        </h2>

        {exams.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {exams.map(exam => {
              const countdown = examService.getDaysRemaining(exam.examDate);
              const isUrgent = !countdown.isPast && countdown.days <= 5;

              return (
                <div
                  key={exam.id}
                  className={`bg-white rounded-3xl p-6 border transition-all flex flex-col justify-between ${
                    countdown.isPast 
                      ? 'border-[#E4DBFC] opacity-60' 
                      : isUrgent 
                        ? 'border-rose-300 shadow-md ring-1 ring-rose-200' 
                        : 'border-[#E4DBFC] shadow-soft hover:shadow-card'
                  }`}
                >
                  <div>
                    {/* Header: Countdown badge */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <span className={`text-xs font-extrabold px-3 py-1 rounded-xl shadow-sm ${
                        countdown.isPast
                          ? 'bg-[#F1EDFF] text-[#756B8A]'
                          : countdown.isToday
                            ? 'bg-rose-600 text-white animate-bounce'
                            : countdown.days <= 3
                              ? 'bg-rose-500 text-white animate-pulse'
                              : 'bg-[#6C4CE3] text-white'
                      }`}>
                        {countdown.text}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditModal(exam)}
                          className="p-1 text-[#756B8A] hover:text-[#6C4CE3] hover:bg-[#F1EDFF] rounded-lg"
                          title="Edit examination"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteExam(exam.id)}
                          className="p-1 text-[#756B8A] hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Delete examination"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-[#241B3D] truncate" title={exam.subjectName}>
                      {exam.subjectName}
                    </h3>
                    <p className="text-xs text-[#756B8A] font-medium">{exam.examType || 'Final Examination'}</p>

                    <div className="mt-4 space-y-2 text-xs text-[#756B8A] bg-[#F8F6FF] p-3 rounded-2xl border border-[#F1EDFF]">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#6C4CE3] flex-shrink-0" />
                        <span className="font-semibold">{exam.examDate}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#6C4CE3] flex-shrink-0" />
                        <span>{exam.examTime || '10:00 AM'}</span>
                      </div>
                      {exam.room && (
                        <div className="text-[11px] text-[#756B8A]">
                          Venue / Hall: <strong>{exam.room}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Revision Checklist Trigger */}
                  <div className="mt-5 pt-4 border-t border-[#F1EDFF] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => openRevisionPlanner(exam)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6C4CE3] hover:text-[#5133B8] hover:underline"
                    >
                      <ListTodo className="w-4 h-4" />
                      <span>Revision Checklist</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No exams scheduled"
            message="Add your midterm, quiz, or final semester exam dates to activate automatic day countdowns and topic revision checklists."
            actionText="Schedule Examination"
            onAction={() => setShowAddModal(true)}
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: ADD / EDIT EXAMINATION                                           */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingExam(null);
        }}
        title={editingExam ? "Edit Examination" : "Schedule New Examination"}
      >
        <form onSubmit={handleSaveExam} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Subject Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Computer Networks"
              value={formData.subjectName}
              onChange={(e) => setFormData({ ...formData, subjectName: e.target.value })}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Exam Date *
              </label>
              <input
                type="date"
                required
                value={formData.examDate}
                onChange={(e) => setFormData({ ...formData, examDate: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Exam Time
              </label>
              <input
                type="text"
                placeholder="10:00 AM - 1:00 PM"
                value={formData.examTime}
                onChange={(e) => setFormData({ ...formData, examTime: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Exam Type
              </label>
              <select
                value={formData.examType}
                onChange={(e) => setFormData({ ...formData, examType: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3] bg-white"
              >
                <option value="Final Examination">Final Semester Examination</option>
                <option value="Midterm">Midterm Exam</option>
                <option value="Class Quiz">Class Quiz / Test</option>
                <option value="Practical Exam">Laboratory / Practical Exam</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Exam Room / Hall (Optional)
              </label>
              <input
                type="text"
                placeholder="Hall B, Room 304"
                value={formData.room}
                onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddModal(false);
                setEditingExam(null);
              }}
              className="px-4 py-2.5 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-sm"
            >
              {editingExam ? 'Save Changes' : 'Schedule Exam'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 2: REVISION PLANNER & TOPICS LIST                                   */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showRevisionModal}
        onClose={() => {
          setShowRevisionModal(false);
          setSelectedExamForRevision(null);
          setRevisionTopics([]);
          setNewTopicName('');
        }}
        title={`Revision Planner: ${selectedExamForRevision?.subjectName || ''}`}
        maxWidth="max-w-xl"
      >
        <div className="space-y-5">
          {/* Add topic form */}
          <form onSubmit={handleAddTopic} className="flex gap-2">
            <input
              type="text"
              required
              placeholder="Add key revision topic (e.g. Dijkstra's Algorithm)..."
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              className="flex-1 text-xs rounded-xl border border-[#E4DBFC] px-3 py-2 focus:ring-2 focus:ring-[#6C4CE3]"
            />
            <select
              value={newTopicPriority}
              onChange={(e) => setNewTopicPriority(e.target.value)}
              className="text-xs rounded-xl border border-[#E4DBFC] px-2 py-2 bg-white"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs"
            >
              Add
            </button>
          </form>

          {/* Topics List */}
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {revisionTopics.length > 0 ? (
              revisionTopics.map(topic => (
                <div
                  key={topic.id}
                  className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                    topic.status === 'mastered'
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : 'bg-white border-[#E4DBFC]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleTopic(topic.id, topic.status)}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                        topic.status === 'mastered'
                          ? 'bg-emerald-500 border-emerald-600 text-white'
                          : 'border-[#E4DBFC] hover:border-brand-500 bg-white'
                      }`}
                    >
                      {topic.status === 'mastered' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>
                    <span className={`font-semibold ${topic.status === 'mastered' ? 'line-through text-[#756B8A]' : 'text-[#241B3D]'}`}>
                      {topic.topicName}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F1EDFF] text-[#756B8A] font-bold">
                      {topic.priority}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteTopic(topic.id)}
                    className="p-1 text-[#756B8A] hover:text-rose-600 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-xs text-[#756B8A]">
                No revision topics added yet. Add critical textbook units and theorems to track mastery!
              </div>
            )}
          </div>

          <div className="pt-2 text-right">
            <button
              type="button"
              onClick={() => setShowRevisionModal(false)}
              className="px-4 py-2 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
};
