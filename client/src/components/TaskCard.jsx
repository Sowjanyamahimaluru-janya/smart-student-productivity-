import React from 'react';
import { Calendar, CheckCircle, Clock, AlertCircle, Trash2, Edit2 } from 'lucide-react';
import { assignmentService } from '../services/assignmentService';

export const TaskCard = ({ task, onToggleStatus, onEdit, onDelete }) => {
  const isOverdue = assignmentService.isOverdue(task.dueDate, task.completed);
  const isDueSoon = assignmentService.isDueTomorrowOrToday(task.dueDate);

  const priorityStyles = {
    High: 'bg-rose-50 text-rose-700 border-rose-200',
    Medium: 'bg-amber-50 text-amber-700 border-amber-200',
    Low: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  };

  return (
    <div className={`p-4 rounded-2xl border transition-all ${
      task.completed 
        ? 'bg-[#F8F6FF] border-[#E4DBFC] opacity-70' 
        : isOverdue 
          ? 'bg-rose-50/50 border-rose-200 shadow-sm' 
          : isDueSoon 
            ? 'bg-amber-50/50 border-amber-200 shadow-sm' 
            : 'bg-white border-[#E4DBFC] hover:border-[#6C4CE3] shadow-soft'
    }`}>
      <div className="flex items-start justify-between gap-3">
        
        {/* Left Checkbox & Info */}
        <div className="flex items-start gap-3 flex-1">
          <button
            type="button"
            onClick={() => onToggleStatus(task.id, task.completed)}
            className={`mt-1 flex-shrink-0 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
              task.completed
                ? 'bg-emerald-500 border-emerald-600 text-white'
                : 'border-[#E4DBFC] hover:border-[#6C4CE3] bg-white'
            }`}
            title={task.completed ? "Mark as pending" : "Mark as completed"}
          >
            {task.completed && <CheckCircle className="w-3.5 h-3.5" />}
          </button>

          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-sm font-semibold ${task.completed ? 'line-through text-[#756B8A]' : 'text-[#241B3D]'}`}>
                {task.title}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F1EDFF] text-[#6C4CE3]">
                {task.subject}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${priorityStyles[task.priority] || priorityStyles.Medium}`}>
                {task.priority} Priority
              </span>
              {task.category && task.category !== 'Assignment' && (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F8F6FF] text-[#6C4CE3] border border-[#E4DBFC]">
                  {task.category}
                </span>
              )}
            </div>

            {task.description && (
              <p className="text-xs text-[#756B8A] mt-1 line-clamp-2">{task.description}</p>
            )}

            <div className="flex items-center gap-4 mt-2 text-xs text-[#756B8A]">
              <span className={`flex items-center gap-1 font-medium ${
                isOverdue ? 'text-rose-600 font-bold' : isDueSoon ? 'text-amber-600 font-bold' : 'text-[#756B8A]'
              }`}>
                <Calendar className="w-3.5 h-3.5" />
                {task.dueDate ? `Due: ${task.dueDate}` : 'No deadline'}
                {isOverdue && ' (Overdue!)'}
                {isDueSoon && !isOverdue && ' (Due Tomorrow!)'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1">
          {onEdit && (
            <button
              onClick={() => onEdit(task)}
              className="p-1.5 text-[#756B8A] hover:text-[#6C4CE3] hover:bg-[#F1EDFF] rounded-lg transition-colors"
              title="Edit assignment"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(task.id)}
              className="p-1.5 text-[#756B8A] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              title="Delete assignment"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
