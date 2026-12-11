import React from 'react';
import { BrandWordmark } from './BrandWordmark';

interface BrandLogoProps {
  compact?: boolean;
  light?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, light = true }) => {
  return (
    <div className="inline-flex flex-col items-center shrink-0">
      <BrandWordmark compact={compact} light={light} />
      <div
        className={`mt-1.5 whitespace-nowrap font-semibold tracking-[0.06em] ${
          compact ? 'text-[9.5px]' : 'text-[10.5px]'
        } ${light ? 'text-lime-100/95' : 'text-emerald-700'}`}
      >
        Alat Tangkap Ikan
      </div>
    </div>
  );
};
