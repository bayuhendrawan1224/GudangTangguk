import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  light?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, light = true }) => {
  return (
    <div className="flex items-center gap-3">
      <img
        src="/images/pak-ujang-logo-mark.jpg"
        alt=""
        className={`shrink-0 rounded-2xl bg-white object-cover shadow-md ${
          light ? 'border border-white/30' : 'border border-emerald-100'
        } ${compact ? 'w-10 h-10' : 'w-12 h-12'}`}
      />
      <div className="leading-tight">
        <div
          className={`font-extrabold tracking-tight ${
            compact ? 'text-base' : 'text-lg'
          } ${light ? 'text-white' : 'text-[#1E293B]'}`}
        >
          Pak Ujang
        </div>
        <div
          className={`text-xs font-medium ${
            light ? 'text-lime-100/90' : 'text-emerald-700'
          }`}
        >
          Alat Tangkap Ikan
        </div>
      </div>
    </div>
  );
};
