import React from 'react';

interface BrandWordmarkProps {
  compact?: boolean;
  light?: boolean;
  className?: string;
}

export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  compact = false,
  light = false,
  className = '',
}) => {
  const outlineColor = light ? '#ffffff' : '#14532d';

  return (
    <div
      role="img"
      aria-label="FATIH TANGGOK"
      className={`inline-flex flex-col leading-none ${className}`}
    >
      <span
        className={`font-extrabold italic tracking-[0.04em] ${
          compact ? 'text-[22px]' : 'text-[32px]'
        }`}
      >
        <span
          style={{ color: 'transparent', WebkitTextStroke: `1px ${outlineColor}` }}
        >
          F
        </span>
        <span className={light ? 'text-lime-300' : 'text-sky-600'}>★</span>
        <span
          style={{ color: 'transparent', WebkitTextStroke: `1px ${outlineColor}` }}
        >
          TIH
        </span>
      </span>
      <span
        className={`mt-1 self-end font-extrabold italic tracking-[0.2em] ${
          compact ? 'text-[9px]' : 'text-[13px]'
        } ${light ? 'text-lime-100' : 'text-emerald-800'}`}
      >
        TANGGOK
      </span>
    </div>
  );
};
