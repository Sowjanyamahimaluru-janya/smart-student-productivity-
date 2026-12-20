import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { assignmentService } from '../services/assignmentService';
import { TaskCard } from '../components/TaskCard';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { 
  ClipboardList, 
  Plus, 
  Calendar, 
  AlertCircle, 
  CheckCircle2, 
  Filter, 
  ArrowUpDown,
  Bell,
  Clock
} from 'lucide-react';

export const AssignmentsPage = () => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  // New / Edit Assignment Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    subject: '',
    dueDate: '',
    priority: 'Medium', // High | Medium | Low
    category: 'Assignment', // Assignment | Quiz | Lab Report | Project | Preparation
    description: ''
  });

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [sortBy, setSortBy] = useState('deadline'); // 'deadline' | 'priority'

  useEffect(() => {
    if (!user?.uid) {
      setAssignments([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribe = assignmentService.subscribeAssignments(user.uid, (data) => {
      setAssignments(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user?.uid]);

  // Form error feedback
  const [formError, setFormError] = useState('');

  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!formData.title.trim() || !formData.subject.trim()) {
      setFormError('Title and Subject are required.');
      return;
    }

    try {
      if (editingTask) {
        await assignmentService.updateAssignment(editingTask.id, formData);
      } else {
        await assignmentService.addAssignment(user.uid, formData);
      }
      setShowAddModal(false);
      setEditingTask(null);
      setFormData({
        title: '',
        subject: '',
        dueDate: '',
        priority: 'Medium',
        category: 'Assignment',
        description: ''
      });
    } catch (err) {
      console.error('Failed to save assignment:', err);
      setFormError(err.message || 'Failed to save assignment. Please try again.');
    }
  };

  const handleToggleStatus = async (taskId, currentStatus) => {
    try {
      await assignmentService.toggleStatus(taskId, currentStatus);
    } catch (err) {
      console.error('Error toggling status:', err);
    }
  };

  const handleDelete = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this assignment?')) {
      try {
        await assignmentService.deleteAssignment(taskId);
      } catch (err) {
        console.error('Error deleting assignment:', err);
      }
    }
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      subject: task.subject,
      dueDate: task.dueDate || '',
      priority: task.priority || 'Medium',
      category: task.category || 'Assignment',
      description: task.description || ''
    });
    setShowAddModal(true);
  };

  // Check if any assignment is due tomorrow
  const dueTomorrowTasks = assignments.filter(a => !a.completed && assignmentService.isDueTomorrowOrToday(a.dueDate));
  const overdueTasks = assignments.filter(a => !a.completed && assignmentService.isOverdue(a.dueDate, a.completed));

  // Sorting comparator
  const priorityRank = { High: 1, Medium: 2, Low: 3 };

  const sortComparator = (a, b) => {
    if (sortBy === 'priority') {
      const pDiff = (priorityRank[a.priority] || 99) - (priorityRank[b.priority] || 99);
      if (pDiff !== 0) return pDiff;
    }
    // Default or secondary sort by deadline
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return new Date(a.dueDate) - new Date(b.dueDate);
  };

  // Filtered lists
  const pendingAssignments = assignments
    .filter(a => !a.completed)
    .filter(a => selectedPriority === 'all' || a.priority === selectedPriority)
    .filter(a => 
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      a.subject.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort(sortComparator);

  const completedAssignments = assignments
    .filter(a => a.completed)
    .filter(a => selectedPriority === 'all' || a.priority === selectedPriority)
    .filter(a => 
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      a.subject.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0));

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#241B3D] tracking-tight flex items-center gap-2.5">
            <ClipboardList className="w-8 h-8 text-[#6C4CE3]" />
            Assignment & Deadline Tracker
          </h1>
          <p className="text-xs sm:text-sm text-[#756B8A] mt-1">
            Manage assignments, quizzes, and project deliverables with automated deadline reminders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setFormData({
              title: '',
              subject: '',
              dueDate: '',
              priority: 'Medium',
              category: 'Assignment',
              description: ''
            });
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6C4CE3] hover:bg-[#5133B8] text-white font-bold text-xs shadow-md shadow-[#6C4CE3]/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Assignment</span>
        </button>
      </div>

      {/* Due Tomorrow / Overdue Reminder Banners */}
      {dueTomorrowTasks.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3 shadow-soft">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-amber-600 animate-bounce flex-shrink-0" />
            <div>
              <p className="font-bold text-sm">Upcoming Deadline Alert!</p>
              <p className="text-amber-800">
                You have {dueTomorrowTasks.length} task{dueTomorrowTasks.length > 1 ? 's' : ''} due today or tomorrow: <strong>{dueTomorrowTasks.map(t => t.title).join(', ')}</strong>.
              </p>
            </div>
          </div>
        </div>
      )}

      {overdueTasks.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between gap-3 shadow-soft">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <div>
              <p className="font-bold text-sm">Overdue Assignments Notice</p>
              <p className="text-rose-800">
                {overdueTasks.length} assignment{overdueTasks.length > 1 ? 's are' : ' is'} overdue. Please submit as soon as possible.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E4DBFC] shadow-soft flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search tasks or subjects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs rounded-xl border border-[#E4DBFC] px-3.5 py-2 focus:ring-2 focus:ring-[#6C4CE3]"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          {/* Priority Filter */}
          <div className="flex items-center gap-1.5 text-xs text-[#756B8A]">
            <Filter className="w-3.5 h-3.5" />
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="text-xs rounded-xl border border-[#E4DBFC] px-2.5 py-1.5 bg-white"
            >
              <option value="all">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="flex items-center gap-1.5 text-xs text-[#756B8A]">
            <ArrowUpDown className="w-3.5 h-3.5" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs rounded-xl border border-[#E4DBFC] px-2.5 py-1.5 bg-white"
            >
              <option value="deadline">Sort by Deadline</option>
              <option value="priority">Sort by Priority</option>
            </select>
          </div>
        </div>
      </div>

      {/* SECTION 1: PENDING ASSIGNMENTS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#241B3D] flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500" />
            Pending Assignments ({pendingAssignments.length})
          </h2>
          <span className="text-xs text-[#756B8A] font-medium">Sorted by {sortBy}</span>
        </div>

        {pendingAssignments.length > 0 ? (
          <div className="space-y-2.5">
            {pendingAssignments.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onToggleStatus={handleToggleStatus}
                onEdit={openEditModal}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No pending assignments"
            message={
              assignments.length === 0
                ? "You haven't added any assignments yet. Keep on top of your deliverables by adding one!"
                : "Great job! All your tracked assignments are completed."
            }
            actionText={assignments.length === 0 ? "Add Assignment" : null}
            onAction={() => setShowAddModal(true)}
          />
        )}
      </div>

      {/* SECTION 2: COMPLETED ASSIGNMENTS */}
      {completedAssignments.length > 0 && (
        <div className="space-y-3 pt-6 border-t border-[#E4DBFC]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#241B3D] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              Completed Assignments ({completedAssignments.length})
            </h2>
          </div>

          <div className="space-y-2.5">
            {completedAssignments.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onToggleStatus={handleToggleStatus}
                onEdit={openEditModal}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT ASSIGNMENT                                              */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingTask(null);
        }}
        title={editingTask ? "Edit Assignment" : "Add New Assignment"}
      >
        <form onSubmit={handleSaveAssignment} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Assignment Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Database Normalization & ER Diagrams"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Subject *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. DBMS"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3] bg-white"
              >
                <option value="Assignment">Assignment</option>
                <option value="Quiz">Quiz / Test</option>
                <option value="Lab Report">Lab Report</option>
                <option value="Project">Project Deliverable</option>
                <option value="Preparation">Lecture Preparation</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Due Date *
              </label>
              <input
                type="date"
                required
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
                Priority *
              </label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2.5 focus:ring-2 focus:ring-[#6C4CE3] bg-white"
              >
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#241B3D] uppercase tracking-wider mb-1">
              Description / Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Include 3NF and BCNF conversion examples with tables..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full text-sm rounded-xl border border-[#E4DBFC] px-3 py-2 focus:ring-2 focus:ring-[#6C4CE3]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddModal(false);
                setEditingTask(null);
              }}
              className="px-4 py-2.5 text-xs font-bold text-[#756B8A] hover:bg-[#F1EDFF] rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-sm"
            >
              {editingTask ? 'Save Changes' : 'Add Assignment'}
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
};
