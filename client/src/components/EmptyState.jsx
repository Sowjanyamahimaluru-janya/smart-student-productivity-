import React from 'react';
import { FolderX, Plus } from 'lucide-react';

export const EmptyState = ({ icon: Icon = FolderX, title, message, actionText, onAction }) => {
  return (
    <div className="text-center py-12 px-4 rounded-3xl border-2 border-dashed border-[#E4DBFC] bg-white/70">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-[#F1EDFF] text-[#6C4CE3] flex items-center justify-center mb-3 shadow-sm">
        <Icon className="w-6 h-6" />
      </div>
      <h4 className="text-sm font-bold text-[#241B3D]">{title}</h4>
      <p className="text-xs text-[#756B8A] max-w-sm mx-auto mt-1 leading-relaxed">{message}</p>
      {actionText && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#6C4CE3] hover:bg-[#5133B8] rounded-xl shadow-md shadow-[#6C4CE3]/20 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4" />
          {actionText}
        </button>
      )}
    </div>
  );
};
