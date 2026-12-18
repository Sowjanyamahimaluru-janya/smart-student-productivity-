import React from 'react';

export const StatCard = ({ title, subtitle, value, icon: Icon, badge, color = 'brand', progress = null, footer = null }) => {
  const colorStyles = {
    brand: 'bg-[#F1EDFF] text-[#6C4CE3] border-[#E4DBFC]',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    indigo: 'bg-[#F1EDFF] text-[#6C4CE3] border-[#E4DBFC]',
    slate: 'bg-[#F8F6FF] text-[#756B8A] border-[#E4DBFC]',
  };

  return (
    <div className="bg-white rounded-3xl p-5 border border-[#E4DBFC] shadow-soft hover:shadow-card transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-[#756B8A] uppercase tracking-wider">{title}</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#241B3D] tracking-tight">{value}</span>
            {badge && (
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${badge.className || 'bg-[#F1EDFF] text-[#6C4CE3]'}`}>
                {badge.text}
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-[#756B8A] mt-1">{subtitle}</p>}
        </div>

        {Icon && (
          <div className={`p-3 rounded-2xl border ${colorStyles[color] || colorStyles.brand}`}>
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>

      {progress !== null && (
        <div className="mt-4">
          <div className="w-full bg-[#F1EDFF] rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                progress >= 75 ? 'bg-emerald-500' : progress >= 50 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}

      {footer && <div className="mt-4 pt-3 border-t border-[#F1EDFF] text-xs text-[#756B8A]">{footer}</div>}
    </div>
  );
};
