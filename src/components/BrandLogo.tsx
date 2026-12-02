import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  light?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, light = true }) => {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex items-center justify-center rounded-2xl shadow-md ${
          light
            ? 'bg-white/20 backdrop-blur-sm border border-white/30 text-white'
            : 'bg-pakujang-gradient text-white'
        } ${compact ? 'w-10 h-10' : 'w-12 h-12'}`}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className={compact ? 'w-6 h-6' : 'w-7 h-7'}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Minimalist net mesh arc */}
          <path
            d="M6 26C6 15 12 7 24 7C27 7 29.5 8.2 31 10"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="3 3"
          />
          <path
            d="M4 28L10 22"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Minimalist fish */}
          <path
            d="M12 19.5C15 14.5 22 13.5 27.5 17.5C29.5 19 30.5 20 31.5 19.5C30.8 21.2 30.8 22.8 31.5 24.5C30.5 24 29.5 25 27.5 26.5C22 30.5 15 29.5 12 24.5C13.8 22.8 13.8 21.2 12 19.5Z"
            fill="currentColor"
            fillOpacity="0.92"
          />
          <circle cx="24.5" cy="21" r="1.4" fill={light ? '#14532D' : '#FFFFFF'} />
        </svg>
      </div>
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
